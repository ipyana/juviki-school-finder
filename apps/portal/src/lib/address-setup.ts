import { ROOT_DOMAIN, SITE_CHECK } from "@juviki/core/schools";

const TRAEFIK_FILE = "/etc/traefik/dynamic/juviki.yml";

/**
 * Instructions for OpenCode that give a school its own address on the server, after its DNS record
 * was added. Kept in English: it is read by a program. See deploy/vps/README.md.
 */
export function addressPrompt(slug: string): string {
  const host = `${slug}.${ROOT_DOMAIN}`;
  return `Give the JUVIKI website one more web address on the VPS: ${host}

The only change is one new router in ${TRAEFIK_FILE}. Don't change any other file, container or site on the server, and don't restart Traefik: it reads the file again by itself. Stop and wait for my approval where it says STOP.

1. Without changing anything, run "dig +short ${host}" and show me ${TRAEFIK_FILE}. If the address doesn't resolve, stop there and tell me that the DNS record is missing.
2. Copy the file to /root/juviki-traefik-before-${slug}.yml, outside the folder Traefik reads.
3. STOP. Show me this router, then add it under "http: routers:", next to juviki-riverside and with the same indentation:

    juviki-site-${slug}:
      rule: "Host(\`${host}\`)"
      entryPoints:
        - websecure
      service: juviki
      tls:
        certResolver: letsencrypt

4. Show me the difference between the copy and the file. It must be only those lines.
5. Wait a minute for the certificate. Then "curl -s https://${host}/site-check" must answer ${SITE_CHECK}, and https://${ROOT_DOMAIN}, https://riverside.${ROOT_DOMAIN}, https://juviki.${ROOT_DOMAIN} and https://portal.${ROOT_DOMAIN} must still open.
6. If anything in step 5 fails, STOP, show me what failed, and offer to put the copy back.`;
}
