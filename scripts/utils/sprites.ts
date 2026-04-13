export const imageUrlExists = async (url: string): Promise<boolean> => {
  try {
    let res = await fetch(url, { method: "HEAD" });
    if (res.status === 405) {
      res = await fetch(url, { method: "GET", signal: AbortSignal.timeout(5000) });
    }
    const contentType = res.headers.get("content-type") ?? "";
    return res.ok && contentType.startsWith("image/");
  } catch {
    return false;
  }
}
