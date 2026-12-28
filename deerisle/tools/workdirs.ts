/** Where the datamine copies of the game, mod and mission files are on this machine. They stay out of the repo. */
const DAYZ = `${process.env.HOME}/Projects/dayz`;

/** Mission files of the Deer Isle 6.1 Experimental server. */
export const MISSION = `${DAYZ}/deerisle-mission/Deerisle-6.0-Experimental/empty.deerisle`;
/** Unpacked configs and scripts: of the S.T.A.G. gear and the vanilla items, of the quest PBOs, and of every mod PBO. */
export const GEAR = `${DAYZ}/deerisle-gear/unpacked`;
export const QUEST = `${DAYZ}/deerisle-quest/unpacked`;
export const MOD = `${DAYZ}/deerisle-weapons/unpacked/1750506510/addons`;
/** Inputs, models and pictures of the item renderer. */
export const ITEMS = `${DAYZ}/deerisle-items`;
/** Pages read from The Crown's own site. */
export const CROWN = `${DAYZ}/crown/web`;
