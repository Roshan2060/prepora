import logging
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .serializers import RegisterSerializer, UserSerializer,CustomTokenObtainPairSerializer
from .email_service import send_verification_email
from .email_verification import verify_email_token
logger = logging.getLogger(__name__)

User = get_user_model()



class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        try:
            send_verification_email(user)
            email_sent = True

        except Exception:
            logger.exception(
                "Failed to send verification email for user %s",
                user.pk
            )
            email_sent = False

        return Response(
            {
                "message": (
                    "Account created. Please check your email."
                    if email_sent
                    else
                    "Account created, but verification email "
                    "could not be sent. Please try again later."
                ),
                "email_sent": email_sent,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class=CustomTokenObtainPairSerializer


class RefreshTokenView(TokenRefreshView):
    permission_classes = [AllowAny]


class VerifyTokenView(TokenVerifyView):
    permission_classes = [AllowAny]


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {"error": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            token = RefreshToken(refresh_token)

            # Ensure the refresh token belongs to the
            # currently authenticated user.
            if str(token.get("user_id")) != str(request.user.pk):
                return Response(
                    {"error": "Invalid refresh token."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            token.blacklist()

            return Response(
                {"message": "Logged out successfully."},
                status=status.HTTP_200_OK
            )

        except TokenError:
            return Response(
                {"error": "Invalid or expired refresh token."},
                status=status.HTTP_400_BAD_REQUEST
            )


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user



class EmailVerificationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        token = request.data.get("token")

        if not isinstance(token, str) or not token:
            return Response(
                {"error": "Verification token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload = verify_email_token(token)
        except ValueError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            try:
                user = User.objects.select_for_update().get(
                    pk=payload["user_id"]
                )
            except (User.DoesNotExist, KeyError, TypeError, ValueError):
                return Response(
                    {"error": "Invalid verification link."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if user.email != payload.get("email"):
                return Response(
                    {"error": "This verification link is no longer valid."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if user.is_email_verified:
                return Response(
                    {"message": "Email is already verified."},
                    status=status.HTTP_200_OK,
                )

            user.is_email_verified = True
            user.save(update_fields=["is_email_verified"])

        return Response(
            {"message": "Email verified successfully. You can now log in."},
            status=status.HTTP_200_OK,
        )
