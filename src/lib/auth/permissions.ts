export const PERMISSIONS = [
  "dashboard.view",
  "analytics.view",
  "products.view",
  "products.create",
  "products.update",
  "products.publish",
  "products.archive",
  "products.delete",
  "categories.manage",
  "orders.view",
  "orders.update",
  "custom_orders.view",
  "custom_orders.update",
  "contacts.view",
  "contacts.update",
  "blog.view",
  "blog.create",
  "blog.update",
  "blog.publish",
  "blog.archive",
  "blog.delete",
  "media.view",
  "media.upload",
  "media.update",
  "media.delete",
  "site_content.view",
  "site_content.update",
  "users.view",
  "users.invite",
  "users.update",
  "roles.manage",
  "audit_log.view",
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];

export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  "dashboard.view": "View the admin dashboard",
  "analytics.view": "View visitor and sales analytics",
  "products.view": "View products",
  "products.create": "Create products",
  "products.update": "Edit products",
  "products.publish": "Publish and unpublish products",
  "products.archive": "Archive products",
  "products.delete": "Permanently delete eligible products",
  "categories.manage": "Manage product categories",
  "orders.view": "View orders and fulfilment details",
  "orders.update": "Update order status and notes",
  "custom_orders.view": "View custom-order requests",
  "custom_orders.update": "Update and assign custom-order requests",
  "contacts.view": "View contact submissions",
  "contacts.update": "Update contact status and notes",
  "blog.view": "View blog drafts and previews",
  "blog.create": "Create blog posts",
  "blog.update": "Edit blog posts",
  "blog.publish": "Publish, schedule, and unpublish blog posts",
  "blog.archive": "Archive blog posts",
  "blog.delete": "Permanently delete eligible blog posts",
  "media.view": "View the media library",
  "media.upload": "Upload media",
  "media.update": "Edit media metadata",
  "media.delete": "Delete unreferenced media",
  "site_content.view": "View homepage and page-header content",
  "site_content.update": "Edit homepage and page-header content",
  "users.view": "View staff accounts",
  "users.invite": "Invite staff accounts",
  "users.update": "Update staff status and role assignments",
  "roles.manage": "Manage role permission assignments",
  "audit_log.view": "View the immutable audit trail",
};

export const SYSTEM_ROLE_KEYS = ["OWNER", "ADMIN", "STORE_MANAGER", "EDITOR", "USER"] as const;
export type SystemRoleKey = (typeof SYSTEM_ROLE_KEYS)[number];

const STORE_PERMISSIONS: PermissionKey[] = [
  "dashboard.view",
  "analytics.view",
  "products.view",
  "products.create",
  "products.update",
  "products.publish",
  "products.archive",
  "categories.manage",
  "orders.view",
  "orders.update",
  "custom_orders.view",
  "custom_orders.update",
];

const EDITOR_PERMISSIONS: PermissionKey[] = [
  "dashboard.view",
  "blog.view",
  "blog.create",
  "blog.update",
  "blog.publish",
  "blog.archive",
  "media.view",
  "media.upload",
  "media.update",
  "site_content.view",
  "site_content.update",
];

export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRoleKey, readonly PermissionKey[]> = {
  OWNER: PERMISSIONS,
  ADMIN: PERMISSIONS.filter((key) => key !== "roles.manage"),
  STORE_MANAGER: STORE_PERMISSIONS,
  EDITOR: EDITOR_PERMISSIONS,
  USER: [],
};

export function isPermissionKey(value: string): value is PermissionKey {
  return (PERMISSIONS as readonly string[]).includes(value);
}
