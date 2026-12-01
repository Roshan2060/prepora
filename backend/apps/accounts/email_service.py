
import os
from urllib.parse import urlencode

import resend

from django.conf import settings
from django.template.loader import render_to_string

from .email_verification import generate_verification_token


def send_verification_email(user):
    resend.api_key = os.environ["RESEND_API_KEY"]

    token = generate_verification_token(user)

    query = urlencode({"token": token})

    verification_url = (
        f"{settings.FRONTEND_URL.rstrip('/')}"
        f"/verify-email?{query}"
    )

    html_content = render_to_string(
        "accounts/verification_email.html",
        {
            "first_name": user.first_name or "Student",
            "verification_url": verification_url,
        },
    )

    response = resend.Emails.send({
        "from": os.environ["RESEND_FROM_EMAIL"],
        "to": [user.email],
        "subject": "Verify your email address | StudyAI",
        "html": html_content,
        "text": (
            f"Welcome to StudyAI!\n\n"
            f"Verify your email address using this link:\n"
            f"{verification_url}\n\n"
            f"This link expires in 24 hours.\n\n"
            f"If you didn't register, ignore this email."
        ),
    })

    return response
