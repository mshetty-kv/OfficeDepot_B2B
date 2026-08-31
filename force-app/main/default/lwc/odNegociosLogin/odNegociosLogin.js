import { LightningElement, api, track } from "lwc";
import login from "@salesforce/apex/ODNegociosLoginController.login";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const LABELS = {
  emailRequired: "Ingresa tu correo electrónico.",
  emailInvalid: "Ingresa un correo electrónico válido.",
  passwordRequired: "Ingresa tu contraseña.",
  invalidCredentials:
    "El correo electrónico o la contraseña son incorrectos. Inténtalo de nuevo.",
  serviceError:
    "No pudimos procesar tu solicitud en este momento. Inténtalo de nuevo más tarde.",
  showPassword: "Mostrar contraseña",
  hidePassword: "Ocultar contraseña"
};

export default class OdNegociosLogin extends LightningElement {
  /**
   * CMS images picked in Experience Builder (ContentReference properties).
   * Builder hands over either a resolved URL or a reference object.
   */
  @api logoImage;
  @api heroImage;
  @api logoAltText = "Office Depot Negocios";

  /** Navigation targets. */
  @api forgotPasswordUrl = "/forgot-password";
  @api learnMoreUrl = "/conoce-mas";

  logoFailed = false;

  @track email = "";
  passwordVisible = false;
  loading = false;

  emailError = "";
  passwordError = "";
  formError = "";

  // Password is intentionally a plain field, never tracked or logged.
  password = "";

  startUrl = "";

  connectedCallback() {
    this.startUrl = this.readStartUrl();
  }

  // ---------- Getters ----------

  get passwordType() {
    return this.passwordVisible ? "text" : "password";
  }

  get passwordToggleLabel() {
    return this.passwordVisible ? LABELS.hidePassword : LABELS.showPassword;
  }

  get submitDisabled() {
    return this.loading || !this.email.trim() || !this.password;
  }

  get emailAriaInvalid() {
    return this.emailError ? "true" : "false";
  }

  get passwordAriaInvalid() {
    return this.passwordError ? "true" : "false";
  }

  get emailInputClass() {
    return this.emailError
      ? "od-field__input od-field__input--error"
      : "od-field__input";
  }

  get passwordInputClass() {
    return this.passwordError
      ? "od-field__input od-field__input--error"
      : "od-field__input";
  }

  get resolvedLogoUrl() {
    return this.logoFailed ? "" : this.toImageUrl(this.logoImage);
  }

  get resolvedHeroUrl() {
    return this.toImageUrl(this.heroImage);
  }

  get heroStyle() {
    const url = this.resolvedHeroUrl;
    return url ? `background-image:url(${url});` : "";
  }

  // ---------- Handlers ----------

  handleEmailChange(event) {
    this.email = event.target.value;
    this.emailError = "";
    this.formError = "";
  }

  handlePasswordChange(event) {
    this.password = event.target.value;
    this.passwordError = "";
    this.formError = "";
  }

  handleTogglePassword() {
    this.passwordVisible = !this.passwordVisible;
  }

  /** Falls back to the text logo when the CMS image cannot be rendered. */
  handleLogoError() {
    this.logoFailed = true;
  }

  handleSubmit(event) {
    event.preventDefault();
    if (!this.validate()) {
      this.focusFirstInvalid();
      return;
    }
    this.authenticate();
  }

  handleForgotPassword(event) {
    this.navigate(event, this.forgotPasswordUrl);
  }

  handleLearnMore(event) {
    this.navigate(event, this.learnMoreUrl);
  }

  // ---------- Internals ----------

  validate() {
    const email = this.email.trim();

    if (!email) {
      this.emailError = LABELS.emailRequired;
    } else if (!EMAIL_PATTERN.test(email)) {
      this.emailError = LABELS.emailInvalid;
    } else {
      this.emailError = "";
    }

    this.passwordError = this.password ? "" : LABELS.passwordRequired;

    return !this.emailError && !this.passwordError;
  }

  focusFirstInvalid() {
    // Query by data-id: LWC rewrites template ids at runtime.
    const selector = this.emailError
      ? '[data-id="email"]'
      : '[data-id="password"]';
    const input = this.template.querySelector(selector);
    if (input) {
      input.focus();
    }
  }

  authenticate() {
    this.loading = true;
    this.formError = "";

    login({
      username: this.email.trim(),
      password: this.password,
      startUrl: this.startUrl
    })
      .then((result) => {
        if (result && result.redirectUrl) {
          window.location.href = result.redirectUrl;
          return;
        }
        this.formError =
          result && result.errorCode === "SERVICE_ERROR"
            ? LABELS.serviceError
            : LABELS.invalidCredentials;
        this.clearPassword();
      })
      .catch(() => {
        // Never surface raw Apex/platform detail to the user.
        this.formError = LABELS.serviceError;
        this.clearPassword();
      })
      .finally(() => {
        this.loading = false;
      });
  }

  clearPassword() {
    this.password = "";
    this.passwordVisible = false;
    const input = this.template.querySelector('[data-id="password"]');
    if (input) {
      input.value = "";
    }
  }

  /**
   * Normalizes a ContentReference value into a URL.
   * Experience Builder passes a resolved URL string in LWR sites, but the
   * value can also arrive as a reference object or a JSON string.
   */
  toImageUrl(value) {
    if (!value) {
      return "";
    }
    if (typeof value === "object") {
      return value.url || value.contentUrl || value.thumbnailUrl || "";
    }
    const text = String(value).trim();
    if (!text) {
      return "";
    }
    if (text.charAt(0) === "{") {
      try {
        const parsed = JSON.parse(text);
        return parsed.url || parsed.contentUrl || parsed.thumbnailUrl || "";
      } catch {
        return "";
      }
    }
    return text;
  }

  readStartUrl() {
    const search = (window.location && window.location.search) || "";
    const match = /[?&]starturl=([^&]*)/i.exec(search);
    return match ? decodeURIComponent(match[1]) : "";
  }

  navigate(event, url) {
    if (!url) {
      return;
    }
    event.preventDefault();
    window.location.assign(url);
  }
}
