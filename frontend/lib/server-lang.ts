import { cookies } from "next/headers"
import { LANG_COOKIE, isLang, type Lang } from "./i18n"

export async function serverLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value
  return isLang(value) ? value : "en"
}
