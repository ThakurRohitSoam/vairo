import { ProductItem, KanbanJob, SavedDesign, CartItem } from '../types';

export const BRAND_ASSETS = {
  logo: 'https://lh3.googleusercontent.com/aida/AEtjO1W143U46woZTY38eib8stPFlME6SdMo9ujoZF111rRZDa3ClO2g6w6ZpO73DY3Ssw3tSPCBaBYb_tdRSa9MyALP6aH4ihFnOVNbpGwK84yLc_MGXDQNBLFSL4mEbCAxpKoWk0-zLSfCRP48Euibf9HhIHxRjYUTpfVAEeoeEVn5fMgwEmrnD1zgr3mKIw-DoX0hXx1YWOE-ArxOWG91lw0dA0CRMGwtAV9n4-bx6M8l2ScDCOZBGEkyFOM',
  userAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA-GLHrxsTL1hpSQGdYTH0YMnz-EVSICo_wdRocKavWaI5WFU6E64WMlQ7XyPMZXudJ-FO1HjvsQOkNu13gIC6cLXShjXQ9CaSmPBaplc41qvzN2gq7DBn7LE217srIK5QVrl7rWxG17tMZ8z3_EeylBslH3NWU8CIwwpwGmFZL0pdOANiHxDEwOfp9HU83YO3gr8jL4KvYux96C_hSiZGarm-Rz82JgLk-a2G20JiQ07ppC-kbouZh',
  tshirtRender: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAJ3N_ePdD3aNgU0ym_BJob5Uu8Od5gmfMt4YqIJyIhN67PbEPGHnzeFZAxgUlrLjVfyi-LWT9UhZByKz7qV-lgzJaPcyS_vF4rMkEj8kw97_nusrSGV3ECWg6r0O6zkQAGJUHO0zXzel_IWqoNUh3vF5lUpfCv3nPdBmIWXhJ_6nQSyXu1hmnJED_f7xWrIoMsUpvq9_bJavhQYiIQPoTruCofRMovUUrS4W8lN-HPmIRqpDoiPMEH',
  activeArtwork: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVDeneLJSkBDH77aBPwY7vdKFZ1HbSlNYIVx9g9CWeM1stxpGLmx_LYrs1OwMzvcB7KvqFKTXKQveiDqD0nOUaTFqZNLodjLCeWpaDaDSE-L79ufGf4OdkJ7l6oNhWUZPnsDK41lhSpwT6Z05B37A4JYPiZ6MQcD2Na8f5kOeU0mr8Yi4F30Zp5G4NukmtxBoj4PnGJHKxeDMwv7avDm6ZuzSIuZPwNyGKm9gWGcVtDLQDhXVUB27c',
  threedMockup: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYQl3T1jm000yYrDQZZpGhinxmBLj-q4_1usw1PE32lZHHndpxigeyRd4P3hbReJT4p-Q2UyUDc1bHFp-ZPOEevznLJrenzjSdoi_OGGXzdnZu4izhBTTschMBPKm_uTuTeZDLhaR2uWtarczZeiapL2t7Mv-J5G9VA435uyGbJMigQjmQmbaBAyNIiVnwpTHGrplZ5aX5mLDGy9ZHmaxr8hf0Rbd09I0T_1nL_8mChr2GbFz05co6',
  threedGraphic: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA0ifQQ41kCbQ7W2_J9zpfcCyDVrU0bpSPKl_DQZLHO-PwIjxoeEOP7qdHqKNFdcg_66uLY7xT-sxBUQpllBv9M9oIcoEB_Oi8izD0arRbTgaMT737rc_bELP5WO0-MiuXGLQN0YTsO0865u8ijxIrKoHhzA_SXxtJk_9CasSt3KhQGnVYZKuJcOE-rWuw2FRVrtBQ4nYpWyRNYDE1PY3el93Tf9QvRCept8XciFAcfQiFsjF4XVZ4x',
  threedViewport: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCk0qJnL5B5pR4AkFjAk03QH_WsSQr4ndFtHJkHbGhYLvMDKYwB4Tbur5f4JdnOwXQ3PKE7xrPDJcO8FNH9NFPSDIwQtOM6v0uh3t0HmXEzoY1vx7ccgxmPiUYttRDw3wwiCZx-6TW8qYshz2RrN9XO8INkyyZX4QNwZelVAuSM4v7d8vIq5bxPfWcFuOmUiUbjNUlD0Wk2IWeO7PkeP0lju2hrxDf373cwLx8HUMi_eYdHI_H9bHGh',
  platenPhoto: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBb-T_7FdBOXHoTCOfrj4FYoJM_Z8sqTSRlUP7jKms2xsz5zUigl9RG2ljS4bBFK4VaUa1J25WfP_xWtgOO5trOvKnS1DXpy0QBBHmR89dS4h765XUBGm86i77WfjKP4IwdxhrSFoRBy847S_e708miakYGk3MlkAuBIeTYXy9zl_yO8lAjWBJhnDBTEPGWgzWTjdyHr4-5RbmKFoE47RrkdpRlEm8_bIoS-lnPeO-u95S2WxCioFiy',
  compareBefore: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBT3s7ftx7SPo7vDjzPnWtrw9W3O9I-8wPxBoqk02fjZvMe4mxQkKAiEHllDP9GFiMe5wreKssTmLwdLFctFJ7Xn1LrHoZiMlGjqX7BRaC8DQxuKhQ-8LgiTCw8R9E5ozKEZqRhj_LMqREfy2rbzzf0u9b40i8YXhZk0E9CzXprmXBU4_YxXFTUw3Sf5lyWYk76YCT3aYWSimXZ4cfpQ_RFJ8FBJ2Ct8W8ckXQml4rMrey908Oj_4Qc',
  compareAfter: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA2uNXsE6rEmNQzRhBj5UlIBSPEMajiTNFa7juGvX8gFfsSNOac-zYlAAtTe4Gf_sqORMK5fPsV0vGuXD5OsCKRe7UKnsN1DcbBcoXMfSIgssq7i1Iop6prFeLpSioEBgSzKcoE9mBSLOOgyFyR-fdub8IxcEZ4x03B0I6azSKlOkktFU3fN1lQ3bU37kTWC-x9SzR636yaJzdIhqeo8hr58dU9ni_yofwzfU9I8EveqyvP9iu1mvqH',
};

export const COLORWAYS = [
  { name: 'Pitch Black', hex: '#111317', bgClass: 'bg-[#111317]' },
  { name: 'Oatmeal Heather', hex: '#cfcac0', bgClass: 'bg-[#cfcac0]' },
  { name: 'Deep Indigo', hex: '#1e294b', bgClass: 'bg-[#1e294b]' },
  { name: 'Washed Olive', hex: '#384334', bgClass: 'bg-[#384334]' },
  { name: 'Raw Off-White', hex: '#ebe8df', bgClass: 'bg-[#ebe8df]' },
  { name: 'Vintage Burgundy', hex: '#4b1e2a', bgClass: 'bg-[#4b1e2a]' },
  { name: 'Mineral Ash Grey', hex: '#535863', bgClass: 'bg-[#535863]' },
  { name: 'Electric Cyber Cyan', hex: '#0b4557', bgClass: 'bg-[#0b4557]' },
];

export const PRODUCTS_CATALOG: ProductItem[] = [];

export const DEFAULT_BLANK_PRODUCT: ProductItem = {
  id: 'default-blank-tshirt',
  name: 'Standard Customizable Tee',
  category: 'Apparel',
  basePrice: 24.99,
  printPrice: 5.00,
  rating: 4.9,
  reviewsCount: 120,
  image: BRAND_ASSETS.tshirtRender,
  mockup3D: BRAND_ASSETS.threedMockup,
  colors: COLORWAYS.slice(0, 4),
  sizes: ['S', 'M', 'L', 'XL', '2XL'],
  printArea: '14" x 16" (Front/Back)',
  dpi: 300,
  description: 'Blank customizable t-shirt canvas for instant custom artwork design.',
  isCustomizable: true,
  isAiReady: true,
  surfaces: ['Front', 'Back'],
};


export const AI_VARIATIONS = [
  {
    id: 'var-1',
    title: 'Cyber Prismatic Tiger',
    style: 'Cyberpunk Neon',
    matchScore: 99,
    resolution: '3840 × 3840 px (300 DPI)',
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCeDz1lIeptw5sd0OLcgRAwn-8Vt-fygYPjoAdpAtdNRF6k4IluY2f9hrxjhoe9SO7iWeiDPrClV6uklqWm1Njb0tmoruyQ_IMKjHBMwwGf_gSPqxqJZNquo3ipNC_YVXvUy5LpXFmD9o89hIqcyMr6QgsLiTxz14TGTToe2JiFVuhaXEzxYgItMb5uKz5Qk7BtJ5ocYE0j4-176fb8gJgP_n94csiHUYuz87yUgBYr75C-juJXkQee',
    badge: 'Active on Canvas',
    badgeType: 'primary',
  },
  {
    id: 'var-2',
    title: 'Cyber Beast Horns',
    style: 'Minimal Vector',
    matchScore: 95,
    resolution: '3600 × 3600 px (300 DPI)',
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB_omEpXcAYsRkAVBlHwb4KvY6G0lUUoRC1ZL4LCL-3aDSopUPrqy7z_qQ438MrANI8KTXEXKlpBtGbLRyVFLLJ7gkeGp46arcoPq9GbQ_KWYKSWpYyYOyumU9_JBSEQRfuajEpwm1z7qehwh1TQg5AYpSTfrjgS7X0xn_3k9SK_g6BXimxvzN9Hh86OHvoIKa8ARVTr2GepYNr_2P2o--UHY0M-6SrK2ATIX3BRZanYwkv9uoplTKe',
    badge: 'Clean Strokes',
    badgeType: 'secondary',
  },
  {
    id: 'var-3',
    title: 'Japanese Kanji Insignia',
    style: 'Vintage Ukiyo-e',
    matchScore: 93,
    resolution: '3600 × 3600 px (300 DPI)',
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCvHN3N6SdDff8eNqDlQ1Mff28yGCLQephiWBIWEuHH8IsblJs5BDpcfXt_uYa7Uf2AM4AkAgKY3HUVFOcXbyb7OmG9zYIn_zXTeF0xp5s3hiZIivC-VRLJZMAVXGv6kAmVP9juqA9JA40cqA7CmSHGjqSB2-77EqPDu5k8R79cZGI9jWec_Rgp1ncHydJbXOgrugTW4UosjMsc4bEKYp4mSJMM2OIrDGqOvyBHYN1t8wXU-wjjlOzd',
    badge: 'Chromatic Shift',
    badgeType: 'tertiary',
  },
  {
    id: 'var-4',
    title: 'Cyber Glitch Mandala',
    style: 'Anime Pop',
    matchScore: 96,
    resolution: '4000 × 4000 px (300 DPI)',
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC491TjOZP35tmBh6caqN08vk0JWmvOGoem3lWr9ggncQB-SXphv7SsbT_wYOa6vk1l57gQ7lEwJNzRMVlKhMfuOD1bPudUctxoTwRlJlW_1hvh8FhP1AlssAoZ-HBPQ1EIDii4FR5sjJtApYC1yJHUZnL26VbjKd58c3HO1AreaP3cMRnGt0hHvQdRSMwCpi2FGTCdET_BH_2xDe0MtNJghc4DSEsRTieo83PuoSoKwuDK1XG_igrc',
    badge: 'Circular Crest',
    badgeType: 'secondary',
  }
];

export const AESTHETIC_STYLES = [
  { id: 'style-cyber', name: 'Cyber Neon', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA48mrfzS4wvOAeP-LhuqzcLaGoTf8LAZDpiNVqtYCQ7JDsjjnh7F7PmOsBLZ5nGB0WpCZyi9ylIGDnkRKL2ofVz-j_qFdncRq_bK0nREzGIyQEz4kFhNvhtkMVPXuLQFCmGLrfjbV8Gkt_ph0HcT2-hT6-V9Uk12SR8P_KvZCJZtUwqUS3TjjWcl4lgN4YOQqy_3-6XchCG8PlSRABQYK9If7SJh10SHIy6DZg5FzUMo8WVx8tBD84' },
  { id: 'style-ukiyo', name: 'Ukiyo-e Wood', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDBTU2Z0gpbKZd5RAeaUZ_PbJrPjUs4Ys0_UPiLgio7OmxP7U-k6A63FrvEboQ12R6IRwKQ-F_ijoneo4DU2uiLKvmOsYErfZn6grmnQriWHeBDLqtjUWYqyunf6vrT3DRCGzaV9oVS3ozOsxMPWwmcWLKnTJaM4CSnQDfd8vbhz7Wc1jQIu2ft_mHaBnID5oeFbV_lMy8gM0cJsViPwtKM1U10WoW_EoCfma3xM-6ROhXIBWhb5y-G' },
  { id: 'style-minimal', name: 'Minimal Line', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB1fVB27j-EHukXDmhCAcgBfoim_2TE-BERjyleSeEFvkxVs6gNfQ3IIaK7rZa2DrXemtkCYyO2YJEVTqNMokMGLf3WsGdkd0q8BZVuyDteCm71OoHPRRTgDPQRwzOrW3N20TUA-UDT74cJHg_oKIvPGf8HNmRdHu6HmbUGl2yydBlArBEQLD8KUJS0sTyM7mSNT157rN0ZC2__QXXNc2ta1mpVQHvUHS4wqBkhipIqvUn8qvfkCgo9' },
  { id: 'style-90s', name: '90s Streetwear', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBdwVCjq7QBgXlXTldOX1b3Ew8opTdyjlp22hLuOZ7uo2oew-GlbYu-EzLiV2QTQIJ7DIUuawTUYUk9B6HmJszEiXdtCfF3Jd2hxBecDXUQFru7Fn_rajYSbnfLBqux8bvkLEkB7t_tuD82tOHrKqPfN-YwFmKP5OHi7ClgN5WnJmQcFjZKxGrdfnFiI1Ocb8-5yCfaX-XCviq_Nml_zrpAo2swT9yNwoIHa9ikBCDwN3QER1BJWOZB' },
  { id: 'style-bauhaus', name: 'Bauhaus Vector', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAV2nf0cXZ7AJvpUY7xTIy-fo5vTFhFnJHejJF2Z-YyLg25-BAHyNsJdstrBa1NJECZbG2eqImGIa2LcJu99SiNDO_WWCNwNKhoLO_49ivj-iPlukeZ8S7PmW3uB0YGdMzt7v7k9-_nDWG4L7s-p0KJ6R3XOrYAGRWSvwssKmp53PrjPGZiIfrDf2ND1p_q3fq9YFi753EzDdP0mXbBh_T0YZdlpiANfiFCyrI38CqYRnzD4yuHJTV6' },
  { id: 'style-comic', name: 'Retro Comic', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBN9GAdo0HxBH7hZSd77kR0QhnkuLYmPkVuyd9ezSEOb0flRTSD8xFAtcQ6Gr_Xb8nPoMrkdJMBsDuxHNUOuuQlyuEn95Hdji8dxUn3OlHM-DFBLklb7kich3Qoip85RsiOkbd8Y3RKI_B8t1H3i7fOR60zQhgnpbRaZ7sJezrJR2BqyEBkJoTlWSRZIbJITzXYcXpsYzapvrX7Prb_-8VATTF9ZA8pfCohKuXGeIi2XqtA2ITMjfbg' },
  { id: 'style-clay', name: '3D Clay', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD_gxLPDmyzKyiLIWj42SN7fLtxHGFHR-rfUqXuM3EbdWnJRYaHxlWY9yTL5AN2Vupf2QfNd1Kwbc6ZlSLn6_VwcPLxTUUx82lIjDggLpBtWDVfgNf9RxWpNK-U3tFe4bHbRCmbsJ2Iog0ANY6QS5pjAaw2kj8lxpM28VBvHfCKCdmqGMr4YBZQf3KGCb1ggj4oQ25168QcWVe-0FlFLIJSL6FhQnItNhHiHb1NG543fUxOSsofRvAQ' },
  { id: 'style-watercolor', name: 'Watercolor', preview: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnOsFGX9qY79PN4BiJUw07u-cCjKgSoL0WlUkrfCCbS1OusZO9api_YJ3owwSI8K-IDDZdMcf67_ym8cgwJQ-CYJL-swfiXiqIhH5N4CR3ExdUZq9AdODWbGjGu4ytvdJRGPVHKHDYdR-TupDhTT1RM7lUPjD-DTeorFqexXmzA9YI0opUdpzgYv9uEDvVNGeKdJvEtnn4xQb1fuSfxUrlMNe2bPljRz_2Ux1Z76sVUID5rYhz3dOL' },
];

export const RECENT_GENERATIONS = [
  { id: 'rec-1', title: 'Cyber Falcon Vector', url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBnNyS-kqA635wxNQ7_uOiL4Caf1Lt3udlXBpF5NVzm0MDzPY1KMkcLAN1sFKz-Sq_WtCADnqcTIRmzBrb3Hyt0zH_QNbbceWD7cmXrY_jNoEt-u5b4TtcUx9WATQY4wmQMb17Or5ox5bDDJdql79_DoUxJ_H3ctJm2Q9vBCfcvcGtNOUlkHTvMK3iunVcdvjpiy4PHt5SFamlZ69PAF44QtJuhmsfNNlZIQAsNkWcTk-zkLMxsiZZe' },
  { id: 'rec-2', title: 'Holo Oni Mask', url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC4PDrEUYW3KMcfksoSFQSZaQ_Kd_DbwBvwI_iziY8f7mytTGZrk1fz46_IAU0LzEP25OiHAc2l6dDIjkNic0jDc75y7LcpYKGTrd-RhXzAHsBn_2pa7mrfc66Z4B2bwv28Jiotpt8SwtnCL2C9pmUniy7veM6ZChkAHyaayM8fKJzFL3eOt-d5VkOpPMUV_N58wAwhNLA7y4qoLBMOwQWQTDl-C6Q_kTWc9Trg4eROV0aqUDWTpwK6' },
  { id: 'rec-3', title: 'Cosmic Botanist', url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAdX3b4W6wd3MsmpMzhI2IilIgt0IBzrpB0t5sczXzEn0nMMhHPW51MNx1t78Tcq4tsDh_EMPiyUxsvGTZUAt4UN19HSkIUDh8uyi-PIc2kiOHk54u2dbpSO4AkIn1HIt1F2c_LzXqIeXgdQQDRriDao0c19Vub0vUJ7t-0C1SApwhN2SwBYGYe3r_BZTT1miJwrKWUI-8o6WPr4vw_oMLUtLSYG2QPnT9BZ5D6Ri-tg66KyrkItxmk' },
  { id: 'rec-4', title: 'Bauhaus Type Block', url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAkrKtmyhtsE_liC4Rjn5XTKiRuy96fELTGapl5EQTRMuQA16ZsOh0QTbNGJKjQV62XhzTQ1kmrcgNIBakv2eU0HqKPTpkaiWWbRwtA6yI1QIrEfsEPZBJm5feORPrjXr9UJzWAxzYYl7Dr4Go8i9yafE95WLcTmpqn7EbpHkiaUfG_BlMj_6lhdVSmx9yMlGab9EKQkElxQXY6velUKDo8QGRz0HuepV5-lSeW2Bqr4lIa8o6T-z8l' },
  { id: 'rec-5', title: 'Acid Melter Logo', url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAZL57TF-Pwb0pTmOzRnRmQ70OWtOcW42XNpGV2biLuPJTFItjGZln-MwqZNpyjZ0iRdTQurIxma2tbuS2F8g-A3qoIf59pj4wp_fDA_p5hTIxaz-QlzHGtaPgGUKGnYRRzdgr6t0SQCsgSHoKnddJonO1AmMDVpcILIkfIkiWN7YEkfRpTC6v4ppspNPmjg26Dc3eU4Ymvh9nFZl1vWFX7MLglDny6OkQ4Tjk_AAAMilDOMDKC3wZ2' },
  { id: 'rec-6', title: 'Golden Scarab Glyph', url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD0hpoZv737Z6jru-ZCIm1kbbWA5WIq1xtcQN-hcij8vjhr7gGqZUegcFn4sX_qEcxDH_J0xU8qyRoCpZTXLW6wLsPytYgtFakElyckAwyBzFvDEFtoU3m2i3OfJ4MrkefuzzoxmEKBMH6kQ1FEXYIxCrVrCdt6FOs86Av-Ao5DYGhChd6ZmSHqO24AYq21QiVaJzUDsjNtUMvDVm0hjboxOUhudTFxGXTjVb_4PzlfObckDqoDuArN' },
];

export const COMMUNITY_PROMPTS = [
  {
    creator: '@NexusCreator',
    avatar: 'NX',
    remixes: '1.8k',
    prompt: 'Cyberpunk samurai girl with holographic koi fish swirling in neon Tokyo rainfall, ukiyo-e woodblock lines, isolated print graphic',
    model: 'Flux Latent 1.1',
  },
  {
    creator: '@VectorLab_X',
    avatar: 'VL',
    remixes: '2.4k',
    prompt: 'Distressed 1994 vintage acid techno tournament flyer, liquid chrome typography, geometric grid prism mascot, direct garment ink',
    model: 'SDXL Vector-Fine',
  },
  {
    creator: '@ArtisanRobotics',
    avatar: 'AR',
    remixes: '940',
    prompt: 'Monstera leaf skeleton made of gold clockwork gears and luminous bioluminescent fiber optics on transparent background',
    model: 'Vairo Engrave v2',
  }
];

export const KANBAN_JOBS: KanbanJob[] = [];

export const INITIAL_SAVED_DESIGNS: SavedDesign[] = [];

export const SAVED_DESIGNS: SavedDesign[] = [];

export const INITIAL_CART_ITEMS: CartItem[] = [];

