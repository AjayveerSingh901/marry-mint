"use client";

import { useEffect, useState } from "react";
import {
  invitationAuthPath,
  invitationPath,
  readInviteFragment,
} from "@/modules/team/contracts";

export function useInviteAuthLink(page: "/login" | "/signup") {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setToken(readInviteFragment(window.location.hash));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return token ? invitationAuthPath(page, token) : page;
}

export function authSuccessPath() {
  const token = readInviteFragment(window.location.hash);
  return token ? invitationPath(token) : "/app";
}
