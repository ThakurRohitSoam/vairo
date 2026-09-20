import boto3
from botocore.exceptions import ClientError

s3 = boto3.client('s3', endpoint_url='http://localhost:9000', aws_access_key_id='vairo_user', aws_secret_access_key='vairo@123')
bucket_name = 'vairo-assets'
try:
    s3.head_bucket(Bucket=bucket_name)
    print(f"Bucket {bucket_name} already exists.")
except ClientError:
    s3.create_bucket(Bucket=bucket_name)
    print(f"Bucket {bucket_name} created successfully.")
