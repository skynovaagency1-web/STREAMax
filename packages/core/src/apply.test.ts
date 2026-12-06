import { describe, expect, it } from "vitest";
import { applicationCountryName, linkLabel, validateApplicationForm, validateContactForm, type CreatorApplicationForm } from "./apply";
import { countryInfo } from "./countries";

const ok: CreatorApplicationForm = {
  kind: "filmmaker", name: "Lagos Lens", legalName: "Tunde Adebayo", email: "t@example.com", country: "NG", city: "Lagos",
  bio: "Short films about Lagos night life and family.", genres: ["Drama"], links: ["https://youtube.com/@x"],
  ageConfirmed: true, rightsConfirmed: true, privacyAccepted: true,
};

describe("join form", () => {
  it("accepts a complete application from abroad", () => {
    expect(validateApplicationForm(ok)).toEqual([]);
    expect(applicationCountryName(ok)).toBe("Nigeria");
  });
  it("asks for the missing pieces", () => {
    expect(validateApplicationForm({ ...ok, email: "nope", links: ["javascript:alert(1)"], rightsConfirmed: false })).toEqual(["email", "links", "rights"]);
  });
  it("allows a country not in the list when named", () => {
    expect(validateApplicationForm({ ...ok, country: "XX", countryOther: "" })).toContain("country");
    expect(validateApplicationForm({ ...ok, country: "XX", countryOther: "Fiji" })).toEqual([]);
    expect(applicationCountryName({ country: "XX", countryOther: "Fiji" })).toBe("Fiji");
  });
  it("labels links", () => expect(linkLabel("https://www.instagram.com/x")).toBe("Instagram"));
  it("checks the contact form", () => {
    expect(validateContactForm({ name: "A", email: "a@b.co", topic: "press", message: "Hello there team" })).toEqual([]);
    expect(validateContactForm({ name: "", email: "x", topic: "other", message: "hi" })).toEqual(["name", "email", "message"]);
  });
});

describe("countries", () => {
  it("knows how each country is paid", () => {
    expect(countryInfo("GB").route).toBe("stripe");
    expect(countryInfo("Nigeria").route).toBe("manual");
    expect(countryInfo("France").zone).toBe("france");
    expect(countryInfo("Atlantis").code).toBe("XX");
  });
});
