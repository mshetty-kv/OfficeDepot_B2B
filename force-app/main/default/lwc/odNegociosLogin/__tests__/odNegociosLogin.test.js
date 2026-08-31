import { createElement } from "lwc";
import OdNegociosLogin from "c/odNegociosLogin";
import login from "@salesforce/apex/ODNegociosLoginController.login";

jest.mock(
  "@salesforce/apex/ODNegociosLoginController.login",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

function createComponent() {
  const element = createElement("c-od-negocios-login", { is: OdNegociosLogin });
  document.body.appendChild(element);
  return element;
}

function setInput(element, selector, value) {
  const input = element.shadowRoot.querySelector(selector);
  input.value = value;
  input.dispatchEvent(new CustomEvent("input"));
  return input;
}

function flush() {
  return Promise.resolve();
}

describe("c-od-negocios-login", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("renders the branded heading, fields and links", () => {
    const element = createComponent();
    const root = element.shadowRoot;

    expect(root.querySelector(".od-form-panel__title").textContent).toBe(
      "Inicia sesión"
    );
    expect(root.querySelector('[data-id="email"]')).not.toBeNull();
    expect(root.querySelector('[data-id="password"]')).not.toBeNull();
    expect(root.querySelector(".od-link--forgot").textContent.trim()).toBe(
      "¿Olvidaste tu contraseña?"
    );
    expect(root.querySelector(".od-link--learn").textContent.trim()).toBe(
      "Conoce más"
    );
    expect(root.querySelector(".od-welcome__title").textContent).toBe(
      "Bienvenido"
    );
  });

  it("renders the CMS logo when one is configured", async () => {
    const element = createComponent();
    element.logoImage = "/cms/delivery/media/logo-key";
    element.logoAltText = "Office Depot Negocios";
    await flush();

    const image = element.shadowRoot.querySelector('[data-id="logo-image"]');
    expect(image).not.toBeNull();
    expect(image.getAttribute("src")).toBe("/cms/delivery/media/logo-key");
    expect(image.getAttribute("alt")).toBe("Office Depot Negocios");
    expect(element.shadowRoot.querySelector(".od-logo-fallback")).toBeNull();
  });

  it("accepts a ContentReference object and applies the hero background", async () => {
    const element = createComponent();
    element.heroImage = { url: "/cms/delivery/media/hero-key" };
    await flush();

    const body = element.shadowRoot.querySelector(".od-body");
    expect(body.getAttribute("style")).toContain(
      "url(/cms/delivery/media/hero-key)"
    );
  });

  it("falls back to the text logo when the CMS image fails to load", async () => {
    const element = createComponent();
    element.logoImage = "/cms/delivery/media/missing";
    await flush();

    element.shadowRoot
      .querySelector('[data-id="logo-image"]')
      .dispatchEvent(new CustomEvent("error"));
    await flush();

    expect(
      element.shadowRoot.querySelector('[data-id="logo-image"]')
    ).toBeNull();
    expect(
      element.shadowRoot.querySelector(".od-logo-fallback")
    ).not.toBeNull();
  });

  it("masks the password by default", () => {
    const element = createComponent();

    expect(element.shadowRoot.querySelector('[data-id="password"]').type).toBe(
      "password"
    );
  });

  it("disables the submit button until both fields are filled", async () => {
    const element = createComponent();
    const button = element.shadowRoot.querySelector(".od-submit");

    expect(button.disabled).toBe(true);

    setInput(element, '[data-id="email"]', "buyer@example.com");
    await flush();
    expect(element.shadowRoot.querySelector(".od-submit").disabled).toBe(true);

    setInput(element, '[data-id="password"]', "secret123");
    await flush();
    expect(element.shadowRoot.querySelector(".od-submit").disabled).toBe(false);
  });

  it("toggles password visibility without changing the value", async () => {
    const element = createComponent();
    setInput(element, '[data-id="password"]', "secret123");
    await flush();

    element.shadowRoot.querySelector(".od-field__toggle").click();
    await flush();

    let field = element.shadowRoot.querySelector('[data-id="password"]');
    expect(field.type).toBe("text");
    expect(field.value).toBe("secret123");

    element.shadowRoot.querySelector(".od-field__toggle").click();
    await flush();

    field = element.shadowRoot.querySelector('[data-id="password"]');
    expect(field.type).toBe("password");
    expect(field.value).toBe("secret123");
  });

  it("blocks submission and shows a format error for an invalid email", async () => {
    const element = createComponent();
    setInput(element, '[data-id="email"]', "not-an-email");
    setInput(element, '[data-id="password"]', "secret123");
    await flush();

    element.shadowRoot
      .querySelector("form")
      .dispatchEvent(new CustomEvent("submit"));
    await flush();

    expect(login).not.toHaveBeenCalled();
    expect(
      element.shadowRoot.querySelector('[data-id="email-error"]').textContent
    ).toContain("válido");
  });

  it("shows a friendly message when credentials are rejected", async () => {
    login.mockResolvedValue({ errorCode: "INVALID_CREDENTIALS" });
    const element = createComponent();
    setInput(element, '[data-id="email"]', "buyer@example.com");
    setInput(element, '[data-id="password"]', "wrong-password");
    await flush();

    element.shadowRoot
      .querySelector("form")
      .dispatchEvent(new CustomEvent("submit"));
    await flush();
    await flush();

    expect(login).toHaveBeenCalled();
    expect(
      element.shadowRoot.querySelector(".od-form__error").textContent
    ).toContain("incorrectos");
  });

  it("shows a service message when the Apex call fails", async () => {
    login.mockRejectedValue(new Error("boom"));
    const element = createComponent();
    setInput(element, '[data-id="email"]', "buyer@example.com");
    setInput(element, '[data-id="password"]', "secret123");
    await flush();

    element.shadowRoot
      .querySelector("form")
      .dispatchEvent(new CustomEvent("submit"));
    await flush();
    await flush();
    await flush();

    const error =
      element.shadowRoot.querySelector(".od-form__error").textContent;
    expect(error).toContain("Inténtalo de nuevo más tarde");
    expect(error).not.toContain("boom");
  });
});
