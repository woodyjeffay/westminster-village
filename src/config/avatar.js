// The choices for a member's character. Profiles store the keys (not the
// colours), and the database only accepts these keys, so if you add an option
// here, add it to the check in supabase/migrations too.

export const SKIN = {
  pale: '#f6d2b0', fair: '#efc29c', golden: '#d9a27a', tan: '#b98058', brown: '#9a6646', deep: '#6e4530',
};
export const HAIR = {
  dark: '#2f2a33', brown: '#5a3a2a', auburn: '#8a3f2a', ginger: '#c0703c', blond: '#e8d07a', grey: '#b8b4c4',
  pink: '#e889b5', blue: '#5a8fd6', green: '#5fb86a',
};
export const SHIRT = {
  navy: '#2c3e78', red: '#d0564f', green: '#4f9d6a', yellow: '#e3b54d', purple: '#9a6ea6', teal: '#5aa7a0',
  pink: '#e889b5', orange: '#e8873a', grey: '#8a8a96', white: '#f4efe2',
};

/** what you look like if you don't choose: pale skin, dark hair, a dark blue t-shirt */
export const DEFAULT_LOOK = { skin: 'pale', hair: 'dark', shirt: 'navy' };

/** a look with anything unknown replaced by the default */
export const cleanLook = (look = {}) => ({
  skin: look.skin in SKIN ? look.skin : DEFAULT_LOOK.skin,
  hair: look.hair in HAIR ? look.hair : DEFAULT_LOOK.hair,
  shirt: look.shirt in SHIRT ? look.shirt : DEFAULT_LOOK.shirt,
});

// Usernames: 3 to 16 letters, digits or hyphens (they're shown in the pixel
// font, which is capitals only). Kept unique regardless of case.
export const USERNAME = /^[A-Za-z0-9][A-Za-z0-9-]{1,14}[A-Za-z0-9]$/;

/** chat messages: short, on one line */
export const SAY_MAX = 80;
