import { describe, expect, it } from "vitest";

import { isLoopbackHost } from "./local-mode";
import { PRIVACY_NOTICE_VERSION } from "./notices";

describe("isLoopbackHost", () => {
  it("accepts only this computer, with or without a port", () => {
    for (const host of [
      "localhost",
      "localhost:3300",
      "127.0.0.1:49152",
      "LOCALHOST:80",
      "[::1]:3300",
    ]) {
      expect(isLoopbackHost(host), host).toBe(true);
    }
  });

  it("refuses any other name, however it is dressed up", () => {
    for (const host of [
      null,
      undefined,
      "",
      "attacker.example:3300",
      "localhost.attacker.example",
      "127.0.0.1.attacker.example:3300",
      "evil-localhost",
      "192.168.1.20:3300",
      "0.0.0.0:3300",
    ]) {
      expect(isLoopbackHost(host), String(host)).toBe(false);
    }
  });

  it("when the server knows its own port, the Host must name that port", () => {
    expect(isLoopbackHost("127.0.0.1:52001", "52001")).toBe(true);
    expect(isLoopbackHost("localhost:52001", "52001")).toBe(true);
    expect(isLoopbackHost("127.0.0.1:52002", "52001")).toBe(false);
    expect(isLoopbackHost("127.0.0.1", "52001")).toBe(false);
  });
});

describe("the notice version", () => {
  it("is the desktop notice, kept in step with services/api", () => {
    expect(PRIVACY_NOTICE_VERSION).toBe("0.6.0");
  });
});
