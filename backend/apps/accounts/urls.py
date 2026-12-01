from django.urls import path

from .views import (
    RegisterView,
    LoginView,
    LogoutView,
    RefreshTokenView,
    VerifyTokenView,
    UserProfileView,
    EmailVerificationView
)


urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),

    path(
        "token/refresh/",
        RefreshTokenView.as_view(),
        name="token_refresh"
    ),

    path(
        "token/verify/",
        VerifyTokenView.as_view(),
        name="token_verify"
    ),

    path("me/", UserProfileView.as_view(), name="profile"),
    path(
    "verify-email/",
    EmailVerificationView.as_view(),
    name="verify_email"
),
]