from django.db import models
from django.contrib.auth.models import AbstractUser
from django.contrib.auth.base_user import BaseUserManager

# Create your models here.


class UserManager(BaseUserManager):

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email Address is required")

        email = self.normalize_email(email)

        user = self.model(
            email=email,
            **extra_fields
        )

        user.set_password(password)
        user.save(using=self.db)

        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        # Superusers are verified by default
        extra_fields.setdefault("is_email_verified", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True")

        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True")

        if extra_fields.get("is_email_verified") is not True:
            raise ValueError("Superuser must have is_email_verified=True")

        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    username=None
    email=models.EmailField(unique=True, max_length=254)
    is_email_verified = models.BooleanField(
        default=False
    )
    USERNAME_FIELD= 'email'
    REQUIRED_FIELDS=[]
    objects=UserManager()

    def __str__(self):
        return self.email