export function getLoginDestination(userType: "CUSTOMER" | "STAFF" | undefined) {
  return userType === "STAFF" ? "/admin" : "/";
}
