import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      userType: "CUSTOMER" | "STAFF";
      status: "ACTIVE" | "INVITED" | "SUSPENDED";
    } & DefaultSession["user"];
  }

  interface User {
    userType: "CUSTOMER" | "STAFF";
    status: "ACTIVE" | "INVITED" | "SUSPENDED";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userType?: "CUSTOMER" | "STAFF";
    status?: "ACTIVE" | "INVITED" | "SUSPENDED";
  }
}
