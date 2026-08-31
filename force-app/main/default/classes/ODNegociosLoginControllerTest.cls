@IsTest
private class ODNegociosLoginControllerTest {
  @IsTest
  static void loginReturnsInvalidCredentialsWhenUsernameBlank() {
    ODNegociosLoginController.LoginResult result = ODNegociosLoginController.login(
      '',
      'pwd',
      null
    );

    System.assertEquals(
      'INVALID_CREDENTIALS',
      result.errorCode,
      'Blank username must be rejected'
    );
    System.assertEquals(
      null,
      result.redirectUrl,
      'No redirect on failed login'
    );
  }

  @IsTest
  static void loginReturnsInvalidCredentialsWhenPasswordBlank() {
    ODNegociosLoginController.LoginResult result = ODNegociosLoginController.login(
      'buyer@example.com',
      '',
      null
    );

    System.assertEquals(
      'INVALID_CREDENTIALS',
      result.errorCode,
      'Blank password must be rejected'
    );
  }

  @IsTest
  static void loginWithUnknownCredentialsDoesNotRedirect() {
    // Site.login() has no Site context in tests: it returns null or throws.
    ODNegociosLoginController.LoginResult result = ODNegociosLoginController.login(
      'unknown@example.com',
      'not-a-real-password',
      '/account'
    );

    System.assertEquals(
      null,
      result.redirectUrl,
      'Unknown credentials must not produce a redirect'
    );
    System.assertNotEquals(
      null,
      result.errorCode,
      'An error code must be returned'
    );
  }

  @IsTest
  static void sanitizeStartUrlAllowsRelativePathsOnly() {
    System.assertEquals(
      '/cart',
      ODNegociosLoginController.sanitizeStartUrl('/cart'),
      'Relative path kept'
    );
    System.assertEquals(
      null,
      ODNegociosLoginController.sanitizeStartUrl('https://evil.example.com'),
      'Absolute URL rejected'
    );
    System.assertEquals(
      null,
      ODNegociosLoginController.sanitizeStartUrl('//evil.example.com'),
      'Protocol-relative URL rejected'
    );
    System.assertEquals(
      null,
      ODNegociosLoginController.sanitizeStartUrl('   '),
      'Blank rejected'
    );
  }
}
