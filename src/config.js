// What whoever runs the site can choose, with variables: `vars` in wrangler.jsonc on Cloudflare. All of it is off until it is asked for.
const NAME = 'Metropolitano';
export const on = v => /^(1|true|yes|on)$/i.test(String(v ?? '').trim());
export const config = env => ({
  name: String(env?.SITE_NAME ?? '').trim().slice(0, 40) || NAME, // the name on the page
  hype: on(env?.HYPE), // the logo in the corner that counts who likes the project
  music: on(env?.MUSIC), // the tunes, in the settings and in Explore
  push: on(env?.NOTIFICATIONS), // notifications, and the favourite trips they remind of
  gira: !!env?.GIRA_KEY?.trim() // are there live bikes, or only EMEL's open list of stations?
});
// for the page, which reads it before anything else: window.CONFIG
export const script = env => `window.CONFIG=${JSON.stringify(config(env)).replaceAll('<', '\\u003c')};`;
