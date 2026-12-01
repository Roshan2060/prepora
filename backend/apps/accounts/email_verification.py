
from django.core import signing

VERIFICATION_SALT = "studyai-email-verification"
VERIFICATION_MAX_AGE = 24 * 60 * 60


def generate_verification_token(user):
    return signing.dumps(
        {
            "user_id": user.pk,
            "email": user.email,
        },
        salt=VERIFICATION_SALT,
    )


def verify_email_token(token):
    try:
        payload = signing.loads(
            token,
            salt=VERIFICATION_SALT,
            max_age=VERIFICATION_MAX_AGE,
        )
    except signing.SignatureExpired:
        raise ValueError("Verification link has expired.")
    except signing.BadSignature:
        raise ValueError("Invalid verification link.")

    return payload
