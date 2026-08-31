/**
 * Server-side authentication for the Office Depot Negocios B2B login page.
 *
 * Site.login() is only functional in an Experience Cloud (Site) request context.
 * Failures are mapped to coarse error codes so the client can show a friendly
 * message without exposing platform detail.
 */
public with sharing class ODNegociosLoginController {
  @TestVisible
  private static final String INVALID_CREDENTIALS = 'INVALID_CREDENTIALS';
  @TestVisible
  private static final String SERVICE_ERROR = 'SERVICE_ERROR';

  public class LoginResult {
    @AuraEnabled
    public String redirectUrl { get; set; }
    @AuraEnabled
    public String errorCode { get; set; }
  }

  /**
   * Authenticates a B2B customer.
   *
   * @param username  Email address entered by the user.
   * @param password  Password entered by the user. Never logged or echoed back.
   * @param startUrl  Optional post-login destination.
   * @return LoginResult with either a redirect URL or an error code.
   */
  @AuraEnabled
  public static LoginResult login(
    String username,
    String password,
    String startUrl
  ) {
    LoginResult result = new LoginResult();

    if (String.isBlank(username) || String.isBlank(password)) {
      result.errorCode = INVALID_CREDENTIALS;
      return result;
    }

    try {
      PageReference destination = Site.login(
        username.trim(),
        password,
        sanitizeStartUrl(startUrl)
      );
      if (destination == null) {
        result.errorCode = INVALID_CREDENTIALS;
        return result;
      }
      result.redirectUrl = destination.getUrl();
    } catch (Exception e) {
      // Swallow the platform message on purpose: it can leak configuration detail.
      result.errorCode = SERVICE_ERROR;
    }

    return result;
  }

  /** Accepts only same-origin relative paths, to block open-redirect attempts. */
  @TestVisible
  private static String sanitizeStartUrl(String startUrl) {
    if (String.isBlank(startUrl)) {
      return null;
    }
    String trimmed = startUrl.trim();
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      return trimmed;
    }
    return null;
  }
}
