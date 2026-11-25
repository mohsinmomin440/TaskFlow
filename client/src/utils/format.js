export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'TF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const firstSection = Object.values(data.errors)[0];
    if (Array.isArray(firstSection) && firstSection.length) {
      return firstSection[0];
    }
    if (firstSection && typeof firstSection === 'object') {
      const firstFieldMsgs = Object.values(firstSection)[0];
      if (Array.isArray(firstFieldMsgs) && firstFieldMsgs.length) {
        return firstFieldMsgs[0];
      }
    }
  }
  return data?.message || error?.message || fallback;
}
