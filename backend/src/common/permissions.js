export const ROLE_PERMISSIONS = Object.freeze({
  admin: Object.freeze(["products.write", "categories.write", "images.write"]),
  editor: Object.freeze(["products.write", "images.write"]),
  viewer: Object.freeze([]),
});

export const ROLES = Object.keys(ROLE_PERMISSIONS);

export const can = (role, permission) => ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
