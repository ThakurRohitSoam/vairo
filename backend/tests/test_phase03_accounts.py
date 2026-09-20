from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from apps.accounts.models import User, Address


class AccountsAuthenticationTest(TestCase):
    def setUp(self):
        self.client_a = APIClient()
        self.client_b = APIClient()

        self.user_a = User.objects.create_user(
            email="usera@vairo.ai",
            password="SecretPassword123!",
            first_name="Alice"
        )
        self.user_b = User.objects.create_user(
            email="userb@vairo.ai",
            password="SecretPassword123!",
            first_name="Bob"
        )

        # Login User A
        login_resp_a = self.client_a.post(reverse('auth_login'), {
            "email": "usera@vairo.ai",
            "password": "SecretPassword123!"
        })
        self.token_a = login_resp_a.json()['token']
        self.client_a.credentials(HTTP_AUTHORIZATION='Token ' + self.token_a)

        # Login User B
        login_resp_b = self.client_b.post(reverse('auth_login'), {
            "email": "userb@vairo.ai",
            "password": "SecretPassword123!"
        })
        self.token_b = login_resp_b.json()['token']
        self.client_b.credentials(HTTP_AUTHORIZATION='Token ' + self.token_b)

    def test_user_registration(self):
        client = APIClient()
        response = client.post(reverse('auth_register'), {
            "email": "newuser@vairo.ai",
            "password": "Password123!",
            "first_name": "Jane",
            "last_name": "Doe"
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("token", response.json())
        self.assertEqual(response.json()["user"]["email"], "newuser@vairo.ai")

    def test_current_user_me(self):
        response = self.client_a.get(reverse('auth_me'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['email'], "usera@vairo.ai")

    def test_profile_retrieval_and_update(self):
        # GET profile
        response = self.client_a.get(reverse('user_profile'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # PATCH profile
        patch_resp = self.client_a.patch(reverse('user_profile'), {
            "phone_number": "+15550199",
            "bio": "Designer & Creator"
        })
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.json()["phone_number"], "+15550199")

    def test_address_crud(self):
        # Create address for User A
        create_resp = self.client_a.post('/api/v1/users/addresses/', {
            "title": "Home",
            "full_name": "Alice Smith",
            "street_address": "123 Main St",
            "city": "Austin",
            "state_province": "TX",
            "postal_code": "78701",
            "country": "United States",
            "is_default": True
        })
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        address_id = create_resp.json()['id']

        # List addresses for User A
        list_resp = self.client_a.get('/api/v1/users/addresses/')
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_resp.json()['results']), 1)

    def test_security_ownership_isolation(self):
        """
        SECURITY INVARIANT: User B MUST NOT access or modify User A's address.
        """
        address_a = Address.objects.create(
            user=self.user_a,
            title="Alice Private Address",
            full_name="Alice Smith",
            street_address="456 Private Ave",
            city="Seattle",
            state_province="WA",
            postal_code="98101",
            country="United States"
        )

        # User B attempts to GET User A's address
        resp_get = self.client_b.get(f'/api/v1/users/addresses/{address_a.id}/')
        self.assertEqual(resp_get.status_code, status.HTTP_404_NOT_FOUND)

        # User B attempts to PATCH User A's address
        resp_patch = self.client_b.patch(f'/api/v1/users/addresses/{address_a.id}/', {
            "street_address": "Hacked Address"
        })
        self.assertEqual(resp_patch.status_code, status.HTTP_404_NOT_FOUND)

        # User B attempts to DELETE User A's address
        resp_del = self.client_b.delete(f'/api/v1/users/addresses/{address_a.id}/')
        self.assertEqual(resp_del.status_code, status.HTTP_404_NOT_FOUND)

        # Address in database remains untouched
        address_a.refresh_from_db()
        self.assertEqual(address_a.street_address, "456 Private Ave")

    def test_logout(self):
        logout_resp = self.client_a.post(reverse('auth_logout'))
        self.assertEqual(logout_resp.status_code, status.HTTP_200_OK)
        # Token is revoked
        me_resp = self.client_a.get(reverse('auth_me'))
        self.assertEqual(me_resp.status_code, status.HTTP_401_UNAUTHORIZED)
