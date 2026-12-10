// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getLocale } from "./i18n.server";

function request(headers: Record<string, string>) {
  return new Request("http://localhost/", { headers });
}

describe("getLocale", () => {
  it("uses the language cookie first", () => {
    expect(
      getLocale(request({ cookie: "lng=ca", "accept-language": "en-US" }))
    ).toBe("ca");
  });

  it("falls back to the first supported Accept-Language", () => {
    expect(getLocale(request({ "accept-language": "fr-FR,ca-ES;q=0.8" }))).toBe(
      "ca"
    );
  });

  it("ignores an unsupported cookie value", () => {
    expect(
      getLocale(request({ cookie: "lng=xx", "accept-language": "ca" }))
    ).toBe("ca");
  });

  it("defaults to English", () => {
    expect(getLocale(request({ "accept-language": "fr-FR" }))).toBe("en");
    expect(getLocale(request({}))).toBe("en");
  });
});
