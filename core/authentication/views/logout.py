from dj_rest_auth.app_settings import api_settings
from dj_rest_auth.jwt_auth import unset_jwt_cookies
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken
from drf_spectacular.utils import extend_schema, OpenApiExample
from core.throttling import AuthRateThrottle


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
    )


@extend_schema(
    tags=['Authentication'],
    summary='Logout user',
    description='''
    Blacklist the refresh token of the current session.

    The refresh token is the only credential this endpoint needs. An access
    token already issued stays valid until its one-hour lifetime ends.
    ''',
    request={
        'type': 'object',
        'properties': {
            'refresh': {
                'type': 'string',
                'description': 'Refresh token to blacklist'
            }
        }
    },
    responses={
        200: OpenApiExample(
            'Logout Success',
            value={'detail': 'Successfully logged out.'}
        ),
        400: OpenApiExample(
            'Bad Request',
            value={'refresh': ['This field is required.']}
        ),
    },
    examples=[
        OpenApiExample(
            'Logout Request',
            value={
                'refresh': 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...'
            },
            request_only=True
        )
    ]
)
class LogoutView(APIView):
    # The refresh token is the credential, so logout also works after the
    # one-hour access token expires. No throttle: the web server calls this for
    # every user from one address, and a bad token fails before any query.
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    def post(self, request, *args, **kwargs):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        refresh_token = (
            serializer.validated_data.get('refresh')
            or request.COOKIES.get(api_settings.JWT_AUTH_REFRESH_COOKIE)
        )
        if not refresh_token:
            raise serializers.ValidationError({
                'refresh': ['This field is required.'],
            })

        try:
            RefreshToken(refresh_token).blacklist()
        except TokenError:
            pass  # Expired or already revoked: the session is over.

        response = Response({'detail': 'Successfully logged out.'})
        unset_jwt_cookies(response)
        return response


@extend_schema(
    tags=['Authentication'],
    summary='Logout user from every session',
    description=(
        'Blacklists every outstanding refresh token owned by the current '
        'user. Existing access tokens remain bounded by their one-hour '
        'lifetime.'
    ),
    request=None,
    responses={200: OpenApiExample(
        'Logout All Success',
        value={'detail': 'Successfully logged out from all sessions.'},
    )},
)
class LogoutAllView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [AuthRateThrottle]

    def post(self, request, *args, **kwargs):
        outstanding_tokens = OutstandingToken.objects.filter(
            user=request.user,
        )
        for token in outstanding_tokens.iterator():
            BlacklistedToken.objects.get_or_create(token=token)

        return Response(
            {'detail': 'Successfully logged out from all sessions.'},
            status=status.HTTP_200_OK,
        )
