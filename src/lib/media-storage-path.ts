// Uploaded files live at <folder>/<uuid>.<extension>. The complete step only accepts this shape.
const STORED_PATH = /^makartistry\/(products|blog|site-content)\/[0-9a-f-]{36}\.[a-z0-9]+$/;

export const isStoredPath = (path: string, folder: string) => STORED_PATH.test(path) && path.startsWith(`${folder}/`);
