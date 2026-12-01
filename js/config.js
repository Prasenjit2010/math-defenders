/* Math Defenders — config.js
   Supabase project for class saving. Leave url empty to run fully offline.
   The publishable (anon) key is meant to be public: the database only allows
   the game's own functions (see supabase/schema.sql), never direct table access. */
(function (MD) {
  MD.CLOUD_CONFIG = {
    url: 'https://ecudbxwgymaelovomnss.supabase.co',
    proxy: '/db',   // on mathdefenders.vercel.app, go through the site's own address (vercel.json) so school filters that block supabase.co don't break saving
    key: 'sb_publishable_VR-qUNt7pFlTMk6McuYdfA_UElP6Pph'
  };
})(globalThis.MD = globalThis.MD || {});
