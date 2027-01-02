# ROC Library

A collection of helper tools for players of Ragnarok Online Classic (ROC): calculators, guides, and lookups.

## Language

**Tool**:
One self-contained helper page aimed at a single player task, such as a calculator, guide, or search.
_Avoid_: Feature, module, app

**Shell**:
The frame shared by every Tool: the Navbar, the Sidebar, and the content area that holds the active Tool.
_Avoid_: Layout, wrapper, chrome

**Home slider**:
The banners at the top of the home page, one poster per event or featured Tool, looping on their own and pausing under the pointer. Of the Scrolls, only the one on sale now has a poster (the older ones stay in the Scroll picker but leave the slider). Each poster keeps its event's own colours in both Theme modes, and its text and pictures are built from the same files as the event's page, so a new round of an event needs no change to the slider. Order: Sagittarius Scroll (dark green), Refine simulator (forge black and ember), Monster x3, 5th Anniversary, 5th Anniversary rewards. They are never hidden by date.
_Avoid_: Carousel, hero, ad

**Monster x3**:
The recurring event that multiplies the EXP and JOB of listed monsters by 3. It runs in Rounds, each with its own period and its own monster list.
_Avoid_: Triple EXP, tipple monster

**Round**:
One run of Monster x3, as announced: a start, an end, and each listed monster with its area and normal EXP and JOB. A new announcement is a new Round, even when some monsters repeat.
_Avoid_: Season, batch

**Bot key page**:
The owner-only page at /botgeneratekey that issues a License Key for the botRedm Bot from the Machine ID its user sends, with an optional name and number of days (empty means permanent). It is in no menu or link and is kept out of search engines, and what really protects it is an admin password; the signing key never leaves the server. Keys it issues are the same as the desktop key generator's, so the Bot accepts them unchanged. Every key it issues is first saved in the **Key record** (Supabase); if the save fails no key is given out, so the record is always complete. The page lists all past keys from the record and can download them as a CSV; "clear list" only hides them on screen.
_Avoid_: Keygen page, admin page

**Key record**:
The permanent list of every License Key the Bot key page has issued: when, Machine ID, name, days, the key itself and its expiry. Kept in Supabase and readable only through the Bot key page after the admin password.
_Avoid_: Log, history, key database

**Feedback page**:
The Tool at /say-something, reached from the Sidebar as "บอกเรา", where any player can send the developer a message: an optional name (or Anonymous, which keeps no name at all) and a message of 5 to 1,000 characters. Each message is saved in Supabase and read by the owner there; the page shows the sender only a thank-you and has no list of messages. It limits each address to 3 messages per 10 minutes.
_Avoid_: Contact page, suggestion box

**Navbar**:
The bar across the top of the Shell, the full width of the screen. It stays fixed to the top while the content scrolls, with the Menu toggle and the logo at the left, and at the right "by Bozm", the support button, the Theme mode control and the Account area. The support button, Theme mode control and Account area also appear in the Sidebar's head, so they are reachable from both.
_Avoid_: Header, topbar, sidebar

**Sidebar**:
The full-screen menu listing every Tool (the screen itself calls them "เมนู" / "menus", since Donate, บอกเรา and Skin UI are links rather than calculators or guides), in a hi-tech look (glowing grid backdrop, a thin scan line, lit corner ticks) whose effects play even when the player's system asks to reduce motion. It is hidden until the player opens it with the Menu toggle, then covers the whole screen: a head with the logo, the support button (to the Donate page), the Theme mode control (light and dark side by side, the current one lit), the Account area, and the close button; a title ("เลือกเมนู ที่ต้องการ") with a search box (it filters by name, one-line purpose or section name as the player types, Enter opens the first match, and it is empty again each time the Sidebar opens); Home in a full-width row of its own; below it the board of numbered sections, one column each on a wide screen (Member, which holds the Member-only Tools Patch Convert, the Costume simulator, the Monster database and the Awakening quest and appears only while a Member is signed in; Events & Tools: 5th Anniversary, Monster x3, Battle Pass Calculator, Random Scroll, MVP Hunter and MUAD; Dungeon: Endless Tower, Faceworm Nest, Toy Factory, Jittlebug and Central Laboratory; Simulator: Refine Simulator, Status & Skill, the Cast calculator and The Flash Calc (ASPD); Community: Donate, บอกเรา and Skin UI). Each section has one colour, worn by its head and its modules; each Tool is a module with a full-colour picture of its own as icon, its name and one-line purpose, cut at two corners like its icon's frame, the current Tool marked "ที่นี่" (on a phone the modules sit two to a row and leave the purpose out, except Home's); and a foot with the Supporters and the copyright line (at the end of the list on a phone). It closes itself when a Tool is chosen, or on Esc or the close button. Patch Convert is listed only while a Member is signed in on that device; everyone else reaches it by its link and a key.
_Avoid_: Drawer, side menu, navbar

**Menu toggle**:
The hamburger button at the far left of the Navbar that opens the Sidebar (the Sidebar's own close button closes it).
_Avoid_: Hamburger, burger, drawer button

**Item card**:
One item's tooltip (name, picture, options, description) laid out as a card that the player can download as a PNG to share. Its heading carries the Chi Ma Prot logo before the item name and the channel name "Chi Ma Prot" under it, both kept in the download. It always uses the light look, whichever Theme mode the player has chosen, so the downloaded picture looks the same whichever mode they browse in. When the item has an Item change, its description carries the Change note marks, and the download shows them too.
_Avoid_: Tooltip, item sheet

**Card illustration**:
The large artwork of a monster card, shown in the game when the player right-clicks the card. Each card has its own, unlike its small inventory picture, which is the same blank card for every card. An item counts as a card when the game lists an illustration for it, not because its name says "Card".
_Avoid_: Card image, card picture, Item card (that is the tooltip card)

**Item change**:
What a Patch alters in an item that already existed: a line of its description, its name, or another of its values, as opposed to a New item. Shown for every item the Patch marks as modified that has such a record.
_Avoid_: Diff, update, edit

**Change note**:
How an Item change shows on the Patch Convert page: in the Item card's description the old words are struck through and the new words highlighted green (a line rewritten almost in full is struck and highlighted whole), and a Removed line stays visible, struck. Changed values the card does not show sit in a box below it, which is on screen only and not in the download.
_Avoid_: Change list, changelog

**Patch key**:
The key in the Patch Convert address (`?Key=`) that opens the page for players once the week's patch notes go out. It changes every week. Without a right key the page says access denied everywhere except on the owner's own computer.
_Avoid_: Password, token

**Member key**:
The second key that opens Patch Convert, given to Members. It never changes, so a Member can look at any week's patch on any day. It opens only that page, nothing in the dev tools.
_Avoid_: Bypass key, master key

**Move rules**:
What the game lets a player do with an item: drop it, trade it, put it in Storage, put it in a Cart, sell it to an NPC, enchant it. Each is allowed or not; one the site does not know is shown as unknown, never guessed.
_Avoid_: Restrictions, flags, trade flags

**Item card banner**:
An advertisement picture at the foot of an Item card, which players call "สปอน". The card shows every banner in the current list, one under another in a fixed order, so the picture a player downloads always matches the screen. The ad-space picture ("พื้นที่สำหรับโฆษณา") is always the last one, and a new banner goes above it. Together with the logo and channel name in the heading it always comes with the downloaded picture, on every device. It is not a Supporter or a Donor. A banner that fails to load is left out rather than stopping the download.
_Avoid_: Sponsor, ad, Supporter

**Costume preview**:
A window on the Patch Convert page, opened by the "สวมใส่" button (a shirt icon) beside the name of a wearable item, that shows the item worn on one standard character (a Novice with one hairstyle), male or female. The player can turn the character through 8 directions, pick one of the three Poses, and pause or resume the motion; the item plays its own effect exactly as its sprite file animates. A headgear sits on the head; a Robe falls in front of or behind the body as the game draws it for that direction; a Hat effect plays around the character; a Footprint is left on the ground as the character walks, at the game's own stride and pace; the stage steps back so the whole trail stays in view, which makes the character smaller than for other items. The button appears for every item the converter found a headgear, a Robe, a Hat effect or a Footprint for, whether or not the game calls it a costume, so an effect item such as Blue Spirit Effect (Middle) or an ordinary headgear can be previewed too. A Footprint item opens in the Walk Pose. It is on screen only and never appears in the downloaded Item card picture.
_Avoid_: Try-on, 3D preview, fitting room, panel

**Costume simulator**:
The Tool at /costume, shown to players as "Simulator Costume ROC", where a player dresses one character from scratch: picks a job of the ROC lines (Class 1-2, High, Awakened, Extended, Super Novice), male or female, a hairstyle, a Hair colour and a Body colour, whether the character rides its Mount, and a headgear for each of the Upper, Middle and Lower places plus a Robe. Unlike the Costume preview, which shows one chosen item on a fixed Novice, it combines several items on the job the player picks. For now only a signed-in Member can open it (no `?Key=`); it is meant to open to everyone later. Its items are the game's costume items (those the game itself marks as a costume) that it already has, not those of Patch Convert's unreleased patch. It offers no weapon or shield.
_Avoid_: Dress-up, Simulator (alone), fitting room

**Mount**:
The creature a job rides in the Costume simulator: Peco Peco (Knight, Lord Knight, Crusader, Paladin, Rebellion), Poring (Novice, Super Novice, Taekwon) or Toad (Kagerou, Oboro). Only a job that can ride one has the switch; headgear and Robe sit higher while riding, as the game places them.
_Avoid_: Pet, vehicle, riding

**Hair colour / Body colour**:
The two dyes of the Costume simulator: Hair colour recolours the hairstyle, and Body colour recolours the clothes of the chosen job, each from the colours the game itself has for it. Headgear has no dye.
_Avoid_: Skin colour, palette (for the player's choice)

**GIF export**:
The "บันทึกเป็น GIF" button in the Costume preview, which saves one loop of what the window shows now (the chosen gender, Pose and direction) as a GIF file named after the item and Pose with no spaces (such as Blue_Spirit_Effect_Walk.gif). The loop is the shortest time the walk cycle, the item's effect and a headgear's own animation all repeat together, never over 6 seconds (past that, the longest of them); the stage colour as shown is part of the picture, and the Logo mark sits in its bottom-left corner. It is unavailable only in a Pose where none of those moves; a headgear that animates itself, such as Costume Divine Twinkling, can be saved in Idle and Sit too. The Logo mark is in the file only, not on screen.
_Avoid_: Record, screenshot, download animation

**GIF settings**:
The three choices the Costume simulator gives before a GIF export: picture size (เล็ก / ปกติ / ชัด, the last being the sharpest and the one chosen at first), smoothness (30, 15 or 10 frames a second, 30 chosen at first) and the longest the GIF may run before it loops (6 or 3 seconds, 6 chosen at first). The Costume simulator draws the scene again at the chosen size, so a bigger size is sharper rather than a shrunken stage; a bigger, smoother or longer GIF is a bigger file. The Logo mark is always in the corner, and the GIF is saved at once, with its file size told afterwards.
_Avoid_: Quality, resolution (for the three together)

**Logo mark**:
The หมากัดหมวด dog logo, the same one before the item name on an Item card, drawn small and round in the corner of a GIF export so the picture says where it came from.
_Avoid_: Watermark, sponsor

**Robe**:
A garment costume such as a cape or wings, worn on the back. It moves frame for frame with the body, and the game's own table decides when it is drawn behind the body (mostly when the character faces the viewer) and when in front.
_Avoid_: Cape (for the whole kind), wing sprite

**Custom Costume**:
A costume the game does not have, made from a designer's own artwork (such as Chizendaisu.Mb, a death-cross worn in the Garment place) and shown in the Costume simulator beside the game's own (and worn all the time by the Novice of the Novice swing in the Cast calculator, where it plays its Idle whatever he does, since it has no casting or attacking motion, but moves with his body as he casts and swings). It has no game item number and no game files; its pictures come from the design, and its animation plays on its own clock instead of following the body's frames. It is previewed locally before it goes to the Asset host.
_Avoid_: Fake item, mod

**Hat effect**:
A looping light effect (an STR file) that a costume item plays around its wearer, such as Whisper's Blessing's ghosts or a magic circle under the feet. Some play behind the character, others over it. It adds light onto the scene, so the Costume preview shows it on a dark stage, at the character's in-game size even when the effect spreads past the window.
_Avoid_: Aura (only some are auras), particle, STR

**Drawn effect**:
A Hat effect or effect stone whose look the game's client works out itself: the game's tables hold only a number for it, with no STR file, so the Costume simulator draws a likeness of it from the game's own pictures of the effect (such as Electric, Pink Glow or Green Floor). Its size against the character is kept as in those pictures. It is not exact, so each is checked against the game's pictures.
_Avoid_: Procedural effect, fake effect

**Footprint**:
An effect item, such as Blue Butterfly Footprint or Flower Garden, that plays a small effect at each step its wearer takes while walking, and may also leave a mark on the ground. It is not a Hat effect: it shows only in the Walk Pose of the Costume preview.
_Avoid_: Footstep effect, Hat effect (for this kind)

**Socket**:
The round button at the corner of a place in the Costume simulator's slot bar. Under Upper, Middle and Lower it takes an effect stone; under Garment it takes a Footprint. Empty, it is dashed with a faded picture; filled, it is solid with the full picture, a dot, and the effect's name under the place.
_Avoid_: Enchant slot, gem

**Pose**:
One of the three motions the Costume preview offers: Idle, Sit or Walk. Idle and Sit are held still (their frames only turn the head); Walk moves the legs, and the character walks on the spot. An item with one effect of its own, such as Cons of Poison, keeps playing that effect whatever the direction or Pose.
_Avoid_: Action, animation, stance

**MUAD**:
The page that shows the equipment set of the character หมากัดหมวด, as a normal set or as a costume/shadow set, with an Item card for each piece.
_Avoid_: Showcase page, gear page

**Central Laboratory**:
The in-game dungeon that the Central Lab Tool covers. Entering it needs the day's Entry code, and it is played in three Stages after a Mini Boss.
_Avoid_: Cenlab, lab (alone)

**Light code**:
The day's code shown as 8 lamps, each lit or dark, which the player copies in the dungeon. It is worked out from the date in Thailand time (GMT+7) and changes at 00:00.
_Avoid_: Binary code, switch code

**Entry code**:
The same day's code as a decimal number, used to enter the Central Laboratory. It always matches the Light code of that date.
_Avoid_: Access code, daily code (alone)

**Stage**:
One of the three timed rounds inside the Central Laboratory (Stage 1–3), each with its own Wait time and its own set of monsters. The Mini Boss round is listed with the Stages but is not timed.
_Avoid_: Round, wave, level

**Wait time**:
How long a player must wait after finishing a Stage before the next can be entered: 2:30 for Stage 1, 1:20 for Stage 2, 2:40 for Stage 3.
_Avoid_: Cooldown, countdown (alone)

**Extra time**:
The 0, 5, 10 or 15 seconds a player chooses to add to every Stage's Wait time before starting its timer. With 15 seconds, Stage 1 counts down from 2:45. The choice is the same for all three Stages and is remembered in the player's own browser.
_Avoid_: Delay, buffer, lead-in

**Stage alarm**:
The sound played when a Stage's timer reaches zero, telling the player they may enter the next Stage. It names the Stage that is ready, so the player knows which one without looking. It plays for a few seconds and stops by itself. Its loudness, including off, is the player's choice for all three Stages, remembered in their own browser, and can be heard beforehand with a test button.
_Avoid_: Beep, sound, notification, alert

**Server Info**:
The panel on the home page that tells the player the state of the server right now: whether it is on or in maintenance, and the current Rate for EXP, DROP and DEATH with the Rate events behind each.
_Avoid_: Server status, status page

**Rate**:
One of the three server multipliers the player cares about: EXP, DROP, or DEATH. EXP and DROP are better the higher they are; DEATH is the share of the death penalty that remains, so lower is better.
_Avoid_: Multiplier, boost (alone)

**Rate event**:
A temporary change to one Rate that runs between a start and an end time (Thailand time), on top of the Base rate. An event that has not started yet is shown as upcoming; one that has ended is not shown.
_Avoid_: Promotion, buff, campaign

**Base rate**:
The Rate the server always has, 100% for each of EXP, DROP and DEATH, before any Rate event.
_Avoid_: Default rate, normal rate

**Maintenance window**:
The period when the server is down for maintenance, so the player cannot log in. It comes about once a week and always starts at 06:00 Thailand time; the day (usually Wednesday) and the time the server comes back change from week to week, as the game announces them.
_Avoid_: Downtime, server off

**Donate page**:
The Tool where a player can voluntarily support the developer by transferring money through the bank QR code or account number shown there. It promises no perks and shows no list of donors. Below the account details it lists two Facebook Contact links (the developer and the page หมากัดหมวด) that open in a new tab. It is reached from the Navbar heart button and from the Sidebar.
_Avoid_: Support page, payment page

**Donor**:
A player who has transferred money on the Donate page, thanked collectively and never listed by name. Thai: ผู้ร่วมสนับสนุน.
_Avoid_: Supporter, sponsor

**Supporter**:
A guild whose logo is shown at the bottom of the Sidebar for backing the site. It is a different thing from a Donor.
_Avoid_: Donor, sponsor

**Visit tracking**:
Google Analytics 4 counting visits and page views on every Tool. It runs only on the live production site, never during development or on preview deployments, and it asks the player for no consent and records no custom events.
_Avoid_: Analytics (alone), GA, stats

**ATK calculator**:
The Tool where a player enters their Status, weapon and bonuses to see the Min, Max and Average damage of one normal attack. It leaves out skill-specific rules, and the target's DEF is a field that starts at 0 and is not yet applied. The entered values stay in the player's own browser, with a reset button.
_Avoid_: Damage calculator, DPS tool

**Status ATK**:
The attack power that comes from the character's Base Level, STR, DEX and LUK, worked out differently for a melee attack and a ranged attack. The game window shows half of what is really counted, so it is counted twice. It receives only the Level 3 multipliers and the skill's % damage.
_Avoid_: Base ATK, stat damage

**Weapon ATK**:
The attack power that comes from the equipped weapon: its Base Weapon ATK, a bonus from STR (or DEX for ranged weapons), a random Variance, and the bonus from Refine. The game window shows only the Base Weapon ATK and the Refine bonus, so the real value is higher. It receives the Level 1, 2 and 3 multipliers and the size penalty of the weapon.
_Avoid_: Equip ATK, gear damage

**Equip ATK**:
Attack power that comes from anything other than the weapon itself: other equipment, consumables, ammunition such as arrows and bullets, buffs from items and skills, and special weapon properties such as "every x refine". It behaves like Weapon ATK except it carries no size penalty.
_Avoid_: Flat ATK, gear ATK

**Mastery ATK**:
Attack power from job Mastery skills, some skill buffs such as Camouflage, and Blacksmith Star Crumbs. It ignores element and receives only the Level 3 multipliers and the skill's % damage.
_Avoid_: Skill ATK

**ATK multiplier**:
A % bonus that raises attack power under a stated condition, in three Levels. Level 1 is the %ATK group. Level 2 is the race, size, element and monster type group. Level 3 is the %melee / %ranged and %Critical damage / %Hit physical damage group, also called Final multipliers. A skill's % damage is not an ATK multiplier.
_Avoid_: Damage bonus, buff %

**Final ATK**:
The attack power after the Weapon ATK, Equip ATK, Status ATK, Mastery ATK and all three Levels of ATK multiplier are combined. It is what skill formulas, %reduction and DEF work on afterwards.
_Avoid_: Total ATK, damage

**ASPD calculator**:
The Tool at /aspd-calc where a player picks a Main job, then a job under it, a weapon and what the other hand holds, enters AGI, DEX and ASPD bonuses, and sees the resulting attack speed and attacks per second. The attack speed is the whole number the game shows, with the value to two decimals beside it. It can also tell how much more AGI or DEX a target ASPD needs.
_Avoid_: The Flash Calc, speed calculator

**Cast calculator**:
The Tool at /cast-calc (it replaces the old VCT calculator) where a player enters one skill's own Base numbers (Fixed cast, VCT, Global CD and Skill CD) in one card, kept apart from what reduces them (the reductions, DEX, INT and ASPD, in a group for each part), and sees how the parts fit together on the Cast bar: when any other skill can be used again and when the same skill can. It shows how far each part still is from reaching 0 (the shortfall). It follows the Renewal rules of the game (not the old Pre-renewal DEX/150 rule), and the ROC patch notes list the same five columns per skill (FCT, VCT, Skill CD, Global CD, Cost SP). It is open to everyone, with no sign-in; its Sidebar tile is in Simulator, under Status & Skill.
_Avoid_: VCT calculator, cast time calculator

**Monster database**:
The Tool at /monsters, shown to players as "Monsters", where a player searches and filters the monsters the game's own files list and opens one to see its details beside the list. It is built only from the game's monster table (MonsterDetail.json): for each monster the game's job code (such as JT_ZOMBIE_DRAGON), the name of its sprite, its drawing size and its effect codes. It has no real names, levels, HP, races, elements or Spawn maps, because the game's files do not hold them; the name shown is the job code made readable ("Zombie Dragon"), with the code itself in the details. An entry that has no job code is not listed. Both its small picture (on each card) and its large picture (in the details) are the monster's own sprite playing the chosen Monster pose, one drawn small and one large, with the monster's Monster effect where the game has a file for it; where the sprite cannot be loaded a card shows the monster's old GIF if there is one, else a placeholder. Its pictures always play, whatever the player's system says about reduced motion, as the GIFs they replace did. For now it is for Members only, like the Costume simulator. It does not use the site's own monster table (the one behind the MVP Hunter and Monster x3).
_Avoid_: Monster list, Monster DB

**Monster pose**:
One of the motions a monster's sprite holds, played in a loop: Idle, Walk, Attack, Hit and Die (a sprite may hold fewer, or more, called "special" ones, whose meaning is not known). One Monster pose is chosen for the whole Monster database, so every card and the details play the same one (it starts on Walk); a monster that does not hold it plays Idle. Only the details can turn the monster to the eight directions; the cards always face south. It is not the Costume preview's Pose.
_Avoid_: Action, animation, stance

**Monster effect**:
A light or ground effect the game puts on a monster (the aura of a boss, a magic circle under its feet), named in the game's monster table by a code such as EF_RED_WAVE1. The Monster database draws it from the game's own effect file where the game has one that can be told from the code; the many that the game's client draws itself (such as EF_GREEN99_3 or EF_BLUELIGHTBODY) are only listed by their code until a picture of them is available. It is not a Hat effect (which a costume item carries).
_Avoid_: Aura, Hat effect (for this kind)

**Fixed cast**:
The part of a skill's casting time that stats cannot shorten, in seconds. Only its own reductions lower it: the seconds reductions (they add up) are taken off first, then the one highest % reduction (% reductions do not add up) is applied to what is left. It never goes below 0.
_Avoid_: Fix

**VCT**:
The variable part of a skill's casting time. It starts from the skill's Base VCT, loses its seconds reduction first, then shrinks with DEX (counted double) and INT (gone when DEX×2 + INT reaches 530), then with the gear % and the skill % (each the sum of its own group, the two groups multiplied).
_Avoid_: Cast time (alone), variable cast

**Global CD**:
The pause after a skill's cast finishes during which the player cannot use any skill, in seconds, lowered by its % reduction (the ROC patch notes' name; the same as the older After-cast delay). The wait the player actually has is the longer of this and the ASPD delay. It starts at the same moment as the Skill CD.
_Avoid_: After-cast delay, ACD, Delay (alone), Cast delay

**ASPD delay**:
The time after a skill's cast during which the character is still finishing its motion and cannot use any skill, set only by ASPD: (200 − ASPD) / 50 seconds (0.14 at ASPD 193). It runs at the same moment as the Global CD; whichever is longer is the wait.
_Avoid_: Motion delay, ASPD wait

**Balance point**:
Shown to players as "จุดสมดุล". The point where a skill's Global CD, after its reductions, equals the ASPD delay. Below it, more ASPD shortens the wait; above it, more Global CD reduction does. Past it on either side, more of the other does nothing for that skill: extra Global CD reduction once ASPD is the longer, or extra ASPD once Global CD is the longer.
_Avoid_: Break-even, sweet spot

**Skill CD**:
The time after a skill's cast finishes during which the same skill cannot be used again, in seconds; other skills can be used once the Global CD is over. ASPD, DEX and INT do not shorten it; only its own reductions do (the seconds reduction is taken off first, then the % reduction applied to what is left). It starts at the same moment as the Global CD, so it only slows the same skill down when it is longer than the wait.
_Avoid_: Cooldown (alone), Skill delay

**Cast bar**:
The picture in the Cast calculator, the largest thing on its page, with the time when any other skill can be used again in large type and the time when the same skill can be used again beside it. It has lanes on one time axis. The cast lane holds Fixed cast then VCT, each sized to its real seconds. Where the cast ends three lanes start at the same moment, each as long as its own seconds: Global CD, ASPD delay and Skill CD. Of Global CD and ASPD delay the longer is drawn strong and the shorter faint, with a mark at the Balance point, and a dashed line marks when other skills become usable (the end of the longer of the two). A lane whose time is 0 is not drawn. It runs by itself in real time, filling left to right with the current part named above it, and starts again at once when it reaches the end (the time the same skill can be used again), with no rest, so one round lasts exactly that many seconds. Each part has its own colour and its own group of fields, and the group ends with the part's result, the steps that led to it and a Shortfall line saying how much of what the player can change (seconds off, DEX×2 + INT points, ASPD) is still missing for it to reach 0; the Global CD / ASPD group's line also gives the Balance point (the total Global CD % reduction that would match the ASPD delay, or the ASPD that would match the Global CD) and, faintly, what is spent past it. The four groups sit under the bar (in a row on a wide screen, stacked on a phone); once the bar has scrolled out of view, a slim copy of it stays pinned under the Navbar. Changing any number restarts it with the new values. It keeps running even when the player's device asks for less motion.
_Avoid_: Cast timeline, cast gauge (that is the small one over the Novice's head)

**Cast gauge**:
The small bar over the head of the Novice in the Novice swing, as the game hangs one over a character that is casting. It shows only while the cast runs (Fixed cast and VCT), fills left to right across the whole cast, and goes the moment the cast ends; a skill with no cast shows none. It is split in the colours of the Cast bar (Fixed cast, then VCT), and the word above it names the part being cast now ("FCT", then "VCT"), where the game writes the skill's name (the Cast calculator has no skill name). It hangs over the Novice's own head, not over what he wears.
_Avoid_: Cast bar (that is the large picture with its lanes), skill name bar

**Skill slot**:
A small round tile over the head of the Novice in the Novice swing, drawn like a slot of the game's hotbar: a game skill's icon, a ring, the seconds left in the middle and its name under it. Three exist, in place of the Cast gauge once the cast has ended, each counting only its own time: **Global CD** (a skill other than the one cast, in the Cast bar's green), **ASPD** (the ASPD delay, with a motion picture rather than a skill icon, in the ASPD delay's own colour) and **Skill CD** (the skill cast itself, in the Cast bar's red). All start together when the cast ends, each goes when its own time is up, and one with no time is not shown. When both the Global CD and ASPD slots are gone, a short Ready flash shows over the head. The icons are fixed samples, not named skills, like the fixed damage; the Cast bar keeps all of its parts and is not replaced by them.
_Avoid_: Skill button, hotbar, circle

**Ready flash**:
The word "READY" that flashes for 0.3 seconds over the head of the Novice in the Novice swing at the moment other skills can be used again (both the Global CD and ASPD Skill slots gone), the same moment as the Cast bar's dashed line.
_Avoid_: Ready icon, done

**Cooldown sweep**:
The dark wipe over a Skill slot's icon that clears clockwise from the top as its time passes, until the whole icon is lit, as the game shows a skill that cannot be used yet.
_Avoid_: Loading circle, spinner

**Cast rate**:
How many times a second a player can use the same skill over and over, shown in the Cast calculator under the Cast bar next to what a maxed ASPD (193) would give. It is one divided by the seconds until the same skill can be used again; when nothing but ASPD sets that time (no Fixed cast or VCT, and no Global CD or Skill CD longer than the ASPD wait) it is the attacks per second of the ASPD calculator (ASPD 190 is 5 a second, 193 is 7). In the Cast calculator a "Hit" means one use of the skill, not one instance of damage from a skill that strikes several times.
_Avoid_: Hit rate, DPS, Hit (alone)

**Novice swing**:
The small scene under the Cast bar's labels in the Cast calculator: a bare-handed male Novice in his default look wearing the Custom Costume Chizendaisu.Mb all the time (no switch), drawn from the same game sprites as the Costume simulator, hitting a Poring that stands facing him. He casts (the game's casting motion) while Fixed cast and VCT run, makes one swing when the cast ends, and stands for the rest of the wait and Skill CD; when nothing but ASPD sets the time he swings again and again. The swing is stretched over the ASPD delay. When a swing lands the Poring flinches, a damage number floats up and fades above it, and the game's bare-handed hit sound plays. The damage is a fixed example, 999,999, the same for every skill, and a Poring has no HP here: it never dies. The sound can be switched off (the choice is kept on the device), and a browser may keep it silent until the player has touched the page once. If the sprites do not load the scene is hidden; if only the Poring or the costume is missing the rest still plays. He keeps moving when the device asks for less motion, and is not one of the Costume simulator's three Poses.
_Avoid_: Attack pose, animation (alone), DPS (for the damage per second line, which is only the example damage times the Cast rate)

**Main job**:
The first job of a line (Novice, Swordman, Acolyte, Magician, Merchant, Archer, Thief, Taekwon, Ninja, Gunslinger), used in the ASPD calculator to narrow the list of jobs to that line.
_Avoid_: Base class, job family

**Class tier**:
The group a job belongs to in the ASPD calculator, which sets the highest ASPD it can reach, shown to players as **Max**: Class 1-2 and High Class stop at 190; Extended and Awakened stop at 193. A High Class job has the same numbers as the Class 2 job it comes from. Awakened holds the twelve Awakened jobs as the game announced them, with Clown and Gypsy as one entry.
_Avoid_: Job tier, class group

**Weapon factor**:
How much ASPD one job gains or loses for holding one kind of weapon, as the game's own table lists it for that job. Mostly a loss, sometimes a gain (a Book for an Awakened High Priest is +1). A shield has its own number per job. An Awakened Assassin Cross has a separate, heavier number for a weapon in the left hand; the other Awakened jobs hold only a shield or nothing there.
_Avoid_: Weapon penalty, weapon delay

**Status & Skill simulator**:
The Tool listed in the Sidebar as "Status & Skill", under Simulator (its page is headed "Status & Skill ROC"), one page with two parts, a Status part (spending status points on STR, AGI, VIT, INT, DEX and LUK; for now it shows no numbers worked out from them, such as HP or ATK) and a Skill tree part (spending skill points). It has two entrances, /status and /skill: both open the same page, the first on the Status part and the second on the Skill tree part, and what the player has entered is kept when moving between them. The player picks any job of the four Class tiers (Class 1-2, High Class, Extended, Awakened), with the same job chooser as the Costume simulator, which draws each main job's jobs as the paths that lead to them (Swordman → Knight → Lord Knight → Awakened Lord Knight); a newly chosen job starts at its highest Base and Job level. It leaves out equipment, buffs, a target monster and damage, and it does not save or share a build for now. Class 3 jobs and Summoner, which the game's files hold, are left out because ROC does not have them. Anyone can open it, with no sign-in (unlike the Costume simulator and the Cast calculator, which are for Members).
_Avoid_: Build calculator, ro-calc, Stat calculator

**Build image**:
The picture the "บันทึกเป็นรูป" button of the Status & Skill simulator saves: one dark HUD card, the same whichever Theme mode the player has, that sums up the whole simulator as it stands, from either part. It holds the logo and the tool's name, the job (its picture, name, the path to it, Base and Job level), the six stats as the player gave them (the Job bonus is left out) with the status points used and left, the skill points used and left, each class stage with the skills that have points set out as the game's skill window sets them (its own places, seven cells to a row, only the skills with points, empty rows and columns left out; icon, level out of the highest, quest skills switched on marked) and, at the foot, the dog Logo mark and the site's address. It is a PNG 1080 wide, drawn at twice that for sharpness, named after the job and levels without spaces (such as Sniper_Base99_Job70.png), and only downloaded, not shared or copied.
_Avoid_: Screenshot, export card

**Level cap**:
The highest Base level and Job level a job can reach, which the Status & Skill simulator takes from the job's group: Class 1-2 99 / 50, High Class 99 / 70, Super Novice 99 / 99, Expanded Super Novice 120 / 70, Kagerou, Oboro and Rebellion 120 / 60, Awakened 120 / 75. The numbers are the owner's, checked against the game, and may differ from other servers' (the same job can have a higher cap elsewhere).
_Avoid_: Max level (alone)

**Status point**:
What a player spends in the Status & Skill simulator to raise STR, AGI, VIT, INT, DEX or LUK. A character has 48 at Base level 1 and gains more with every Base level, by the table of the server software the game is built on (1,273 in all at Base level 99). Raising a stat costs more the higher it already is: 2 points while it is 1 to 10, 3 while it is 11 to 20, and so on, a point more for each ten. A stat's most is 99, and 130 from Base level 100 (only the jobs whose Base level cap is 120 get that far). Past 99 each further point costs more: 16 for the stats 100 to 104, 20 for 105 to 109, and so on, 4 more for each five. That price table is checked against the game (99 to 100 costs 11, 100-104 16, 105-109 20, 110-114 24, 115-119 28, 120-124 32, 125-129 36, and 130 is the most), and so is the total of 1,765 points at Base level 120.
_Avoid_: Stat point, AP

**Job bonus**:
The free +1 to a stat (STR, AGI and so on) that a job gives at certain Job levels, shown beside that stat in the Status & Skill simulator. An Awakened job uses the table of the High Class job it grows from.
_Avoid_: Class bonus

**Skill point**:
What a player spends in the Skill tree. One is gained for each Job level above 1, in every job along the line: a Novice gets 9, so the totals are carried over, such as 107 for a Class 2 job at Job level 50, 127 for a High Class job at 70 and 201 for an Awakened job at 75 (the last is worked out the same way and not yet checked in the game).
_Avoid_: SP (that is the game's Spell Point), job point

**Class stage**:
One class of the line that leads to a job, with the skill points that class gives, as the Skill tree sets them side by side, each named for its job: Novice (9 points), Archer (49), Hunter (49), or for a trans line Archer (49) and Sniper (69), and for an awakened line Archer (49) and Awakened Sniper (143). A Sniper and an Awakened Sniper are different jobs: they differ in how many points they have and in how high some skills go (Bowling Bash stops at Lv 10 for a Knight or Lord Knight and reaches Lv 15 for an Awakened Lord Knight). A High Class job fills its Class 2 job's tab and its own from one budget (69), and an Awakened job adds its points to that (69 + 74 = 143); each stage is one board in the Skill tree: a single grid holding all the skills of its job and the jobs it includes (a Hunter's board shows Hunter only, a Sniper's shows Hunter and Sniper together as one set of skills, an Awakened Sniper's adds the Awakened skills). Where a board holds several jobs, each skill carries a colour mark for the job it comes from, and a key above the grid names each job with the points put in and how many skills and levels it has to offer; every skill stays at the place the game gives it (seven cells to a row; the game puts a trans or awakened job's skills in the empty cells of its Class 2 job's grid, so the jobs of a board never clash). The game gives a class's points to that class and makes a player use all of them before changing job, so the Skill tree keeps the order: a class takes no more than its own points, a class's skills stay locked (a lock on its button and a message naming the class to finish, with the points it still has) until every class before it is used up, and points cannot be taken out of an earlier class while a later one holds points. A class whose skills cannot take all its points counts as used up when it has every skill at its highest level (an Awakened job has more points than its skills can use).
_Avoid_: Tier (that is the Class tier), step, C1 / C2 (not used on the page)

**Raise with needs**:
What a click on a skill's "+" does in the Skill tree when the skill needs other skills first: it raises each of them (and what they need) to the level asked for and then the skill itself, in one step, taking the points of the whole chain, and says which skills it raised. When the points left do not cover the chain, or a needed skill is not in the job's line, it does nothing and says why. The "max" button goes as high as the points left and the class's own points allow (the skills it needs included): with 6 points left it raises the skill by the levels 6 points buy, and only says it cannot when not even one more level fits. A skill from a quest in the chain is switched on free.
_Avoid_: Auto-learn, auto prerequisite

**Quest skill**:
A skill the game gives for completing a quest, not for a skill point (First Aid, Trick Dead, Charge Attack, Holy Light and others; the game's own description says "Complete quest"). In the Skill tree it costs no point and is switched on or off as learned, and once on it counts as a need of the skills that ask for it.
_Avoid_: Platinum skill (only some of them are), free skill

**Skill tree**:
The skills of the job the player has picked, with each skill's own maximum level, the skills it needs first and the points put into it, as the game's own files list them. For a job of Class 1-2 or High Class it is the tree of that job; for an Awakened job it is the whole line, Class 1, Class 2 and High Class together, with the Awakened maximum levels and the Awakened skill Full Throttle added.
_Avoid_: Skill list, skill build

**Awakened job**:
One of the twelve jobs of the Awakened tier (Lord Knight, Paladin, High Priest, Champion, High Wizard, Professor, Whitesmith, Creator, Sniper, Clown / Gypsy, Assassin Cross, Stalker), named "Awakened" and the High Class job's name, such as Awakened Sniper (the Status & Skill simulator lists Clown and Gypsy apart, since their skills differ). Its skills are all those of its Class 1, Class 2 and High Class jobs, with higher maximum levels for some, plus Full Throttle. The game's files also hold two further Awakened stages with still higher levels; the Tool shows only the first until the game has the others.
_Avoid_: Trans (alone), Awake (alone), Third job

**Refine simulator**:
The Tool at /refine where a player picks a piece of equipment (Armor or Weapon Lv.1-4), a Refine material, the Refine level it is at now and the one wanted, and refines it by pressing a button (or lets Auto keep refining until the wanted level), watching the smith strike and the word Success or Fail. It shows what reaching the wanted level costs on average beside what the refining actually used. It also refines BP equipment, a separate kind of refining with its own rules. It is open to everyone.
_Avoid_: Refine calculator, upgrade simulator

**Refine level**:
The +N a piece of equipment carries (+0 to +15). Each step up has its own chance of success, set by the equipment, the Refine material and whether the Event rate applies.
_Avoid_: Upgrade level, plus

**Refine material**:
The ore spent on one Refine attempt. It comes in two groups with separate rate tables: the ordinary group (Oridecon, Elunium, HI Oridecon, HI Elunium) and the Enriched/HD group (Enriched Oridecon, Enriched Elunium, HD Bradium, HD Carnium). Weapons take the Oridecon/Carnium kind and Armor the Elunium/Bradium kind, so the player only picks the group and whether it is HI/HD.
_Avoid_: Ore (alone), stone

**Material plan**:
The player's list of which Refine material to use from which Refine level on ("from +4 Oridecon, from +8 HD Carnium"), its first row starting at the current Refine level. Every Refine attempt uses the row that covers the level it starts from, so a Downgrade back below a row's level returns to the earlier material.
_Avoid_: Ore switch, material schedule

**Average cost**:
What reaching the wanted Refine level takes on average with a Material plan, worked out without refining: Refine attempts, each Refine material by count, Zeny (materials and Refine fees), Breaks and Downgrades. Shown as "เฉลี่ย".
_Avoid_: Expected cost, estimate

**Stock to prepare**:
How many of each Refine material a player should have to reach the wanted Refine level with a 50% and with a 90% chance. Shown as "ควรเตรียม".
_Avoid_: Safe amount, budget

**Summary range**:
The part of a refining run, from one Refine level to a higher one, that the summary of what was actually used is shown for ("ช่วงที่ดู"), such as +9 → +13 of a run from +0 to +13. It counts everything spent from the first time the run reached the lower level until it reached the higher one, Downgrades below the lower level and the climb back included. In a BP run that goes on to BP options, "Options" is one more point after the wanted level, so a range can take in the options or be the options alone. The whole run ("ทั้งหมด") is shown until the player picks a range, and a range can be picked at any time: one the run has not reached yet says so, and one it is still in shows what it has used so far. The estimate is always for the whole plan.
_Avoid_: Filter, segment, sub-plan

**Refine attempt**:
One strike of the smith: one Refine material spent and either a Success (the Refine level rises by one) or a Fail.
_Avoid_: Try, hit

**Refine fee**:
The Zeny the smith charges for each Refine attempt, set by the kind of equipment (Weapon Lv.1-4 or Armor). The Refine simulator starts from the game's usual fees and lets the player change them.
_Avoid_: Refine cost (that is the whole sum), NPC fee

**Price unit**:
The money a price in the Refine simulator is written in: Zeny or baht, chosen for each Refine material and the Blacksmith Blessing on its own. A Refine fee is always Zeny.
_Avoid_: Currency

**Baht rate**:
The baht the player pays for 1 M Zeny, written by the player ("บาท / 1M"); not an official price. It turns baht prices into Zeny and the whole sum into baht.
_Avoid_: Exchange rate, Zeny price

**Break**:
The result of a Fail with an ordinary or Enriched material: in the game the equipment is destroyed. The Refine simulator counts it but carries on from the same Refine level, as though the player had another piece at that level, since it does not price equipment.
_Avoid_: Destroy, burn

**Blacksmith Blessing**:
An item (BSB on the page) spent beside the Refine material that keeps a Fail from doing anything: the equipment neither breaks nor drops. It works with every Refine material, does not change the chance of success, and can be used on attempts from +7 up to +13, more of them the higher the level (1 at +7, 2, 4, 7, 11, 16, then 22 at +13). In the Refine simulator the player switches it on from a chosen level up to +13.
_Avoid_: Protection, anti-break, กันแตก (in code)

**Protected**:
A Fail that a Blacksmith Blessing or a God Furnace kept: the equipment stays at the same Refine level. Counted apart from Break and Downgrade.
_Avoid_: Safe fail, saved

**Downgrade**:
The result of a Fail with an HI or HD material, or of any Fail on BP equipment: the equipment survives and its Refine level drops by one (never under a Refine floor).
_Avoid_: Drop, fall back

**BP equipment**:
Equipment from a Battle Pass that is refined only at the event's own smith, with its own table of chances, Mysterious Medals and Zeny per step; a Fail is a Downgrade, never a Break, and no guarantee or Blacksmith Blessing can be used.
_Avoid_: Refine BP item, pass gear

**BP type**:
A group of BP equipment refined with the same table, such as Shadow Weapon, Shadow Shield, Infinity Boots, Zodiac Manteau or Zodiac Boots. The simulator offers those five, in that order (all on the Shadowed Dream table); Infinity Boots, Zodiac Manteau and Zodiac Boots have BP options, the Shadow types do not, since their only extra is an option box whose chances are unknown.
_Avoid_: BP category, BP class, Boots Zodiac (say Zodiac Boots), Boots Infinity (say Infinity Boots)

**Mysterious Medal**:
The material BP equipment is refined with; each step takes its own number of them.
_Avoid_: Medal coin, BP ore

**Refine floor**:
A Refine level BP equipment cannot fall under once it has reached it (+4, +7 and +10 in the Shadowed Dream table): a Fail there leaves it where it is.
_Avoid_: Safe level, checkpoint

**God Furnace**:
An item spent beside the Mysterious Medals that keeps a Fail on BP equipment from dropping a level, making it Protected. Each step takes its own number of them (none on the steps that start at a Refine floor, where a Fail cannot drop anyway), spent whether the attempt succeeds or fails. In the simulator the player chooses it step by step.
_Avoid_: BP protection, กันแตก (in code)

**God Hammer**:
An item spent beside the Mysterious Medals that gives a BP attempt the step's God Hammer chance, the event table's own total for that step (in the Shadowed Dream table it is 10 points above the usual chance, never above 100%). One is spent on each attempt, whether it succeeds or fails. In the simulator the player chooses it step by step, together with or apart from the God Furnace.
_Avoid_: Rate up, BP hammer

**BP option**:
Enchanting Infinity Boots, a Zodiac Manteau or Zodiac Boots at the event's Enchant Machine: filling the Option slots of its Option set in order, each slot raised to its highest level before the next can be started. The Zodiac ones need the equipment at +9 or higher, so in the simulator it follows refining in the same run (refine to the target, then the options), while its summary is kept apart from refining's.
_Avoid_: Shoes enchant, random option (that is one Option roll)

**Option set**:
The Option slots a BP type has, in the order they are filled, with what each can hold and costs, and its Option material. Zodiac Boots and Zodiac Manteau: slots 4 and 3 (six options each, levels 1-5) then slot 2 (Spirit of Knight); they differ only in the material and the sixth option. Infinity Boots: slot 4 (one of six options the player chooses, levels 1-4) then slot 3 (one of six Special options).
_Avoid_: Enchant table

**Option slot**:
One of the places on BP equipment that holds an option: on Zodiac, slots 4 and 3 take an option chosen by an Option roll and slot 2 the Special option; on Infinity Boots, slot 4 an option the player chooses and slot 3 a Special option chosen by an Option roll.
_Avoid_: Socket, card slot

**Option roll**:
Drawing one of the slot's six options at level 1 into an empty Option slot (Zodiac: Expert Archer, Fighting Spirit, Expert Magician, Spell, Attack Delay, and Critical on the Boots or LUK+1 on the Manteau; Infinity Boots slot 3: the six Special options). On Zodiac it always gives an option; on Infinity Boots it may give nothing, leaving the slot as it was. The simulator takes each option as equally likely, since the events do not say. Infinity Boots slot 4 has no roll: the player chooses its option (Fighting Spirit, Expert Archer, Spell, Vitality, ASPD, Lucky) and it is put on at level 1.
_Avoid_: Random enchant, gacha

**Option upgrade**:
Raising the option in an Option slot one level (up to 5) for its Option material, Mysterious Medals and Zeny; a failure spends them and drops it one level, never under level 1.
_Avoid_: Enchant level up, refine option

**Special option**:
The option of the last slot that is not one of the ordinary ones: on Zodiac, Spirit of Knight in slot 2, raised from level 1 to 5 with its own table; on Infinity Boots, one of six (Bear's Power, Muscle Fool, Hawkeye, Runaway Magic, Lucky Day, Speed of Light) drawn into slot 3, with no levels.
_Avoid_: Slot 2 enchant, special enchant

**Option reset**:
Clearing an Option slot for Zeny so it can be rolled again (on Infinity Boots slot 4 is cleared only by clearing every slot, needed only to change the option it holds); the simulator resets a slot whenever an Option roll gives an option the player did not want.
_Avoid_: Reroll (that is the roll after it)

**Option material**:
What every Option roll, Option upgrade and Special option step takes besides Mysterious Medals and Zeny: Enchant Stones for Zodiac Boots, Gray Shards for a Zodiac Manteau, Shattered Magic Stones for Infinity Boots.
_Avoid_: Enchant cost

**Enchant Stone**:
Enchant Stone (Battle Pass), the Option material of Zodiac Boots. One is traded for 50 Oridecon or 50 Elunium, so the simulator counts and prices it as that ore.
_Avoid_: Enchant gem, BP stone

**Gray Shard**:
The Option material of a Zodiac Manteau, priced as itself. The event poster does not give a Manteau's Option upgrade costs and chances, so the simulator takes those of Zodiac Boots and says so.
_Avoid_: Grey shard, shard

**Shattered Magic Stone**:
The Option material of Infinity Boots, priced as itself. Its costs and chances come from the Moonlight Battle Pass poster; only which Special option a roll gives is assumed (equally likely).
_Avoid_: Magic stone, shard

**Event rate**:
The higher chance of success the game gives during a refine event, shown in the event's table beside the usual chance. The Refine simulator uses it by itself during the event's dates, and the player can switch it on or off.
_Avoid_: Bonus rate, boosted rate

**Map viewer**:
The shared view that shows one game map's terrain in 3D, which the player can rotate, tilt and zoom with mouse or fingers. Each map gets its own page that opens the same Map viewer. It can colour the ground by height or light, and can overlay which cells are walkable. It shows the ground and the still objects placed on it, such as buildings, walls and trees, in the real-surface mode; the black map shows the ground only. It is lit the way the map's file says (colour and direction of the light), so a night map looks dark; a switch brings back an even bright light. Water, effects, sounds and animation are not shown.
_Avoid_: Map page, 3D map

**New map**:
A game map whose files came with the latest patch, such as a new dungeon or event map. The Patch Convert page lists the patch's New maps by name behind a "แผนที่ใหม่" button at its top right, and shows the chosen one in the Map viewer; with no New maps the button is not there. The list is kept by hand.
_Avoid_: Patch map, event map (for this meaning)

**New item**:
An item that comes with the latest patch for the first time. The Patch Convert page lists New items under "ใหม่", which is the list it opens on; an item with no kind recorded counts as a New item.
_Avoid_: Patch item (for this meaning)

**Modified item**:
An item that already existed and was changed by the latest patch. The Patch Convert page lists Modified items under "แก้ไข"; "ทั้งหมด" lists both kinds together.
_Avoid_: Updated item, changed item

**Hint map**:
A Map viewer page that also carries a dungeon's guide under the map: how to enter, the route, the monsters and the rewards. Jittlebug is the first. Positions of doors, boss rooms and NPCs are not shown until they are recorded. The map is not loaded until the player asks for it with a button that says about how much it downloads, so the guide opens quickly on a slow connection.
_Avoid_: Dungeon page, guide page

**Faceworm Nest**:
The Hint map of the dungeon whose game map is 1@face. It is one game map divided into four Zones. Over the Map viewer it pins the Warps, Treasure chests, Mini bosses and the MVP (Faceworm Queen) at the cells the guide's author marked, and can draw the Recommended routes; the monsters' details (HP, element, drops) are written outside the map, under it. Pressing a pin shows nothing. Each pin is a small picture standing on the cell the author marked, as the game numbers it: a portal for a Warp, a chest for a Treasure chest, and the monster's own picture for a Mini boss and the MVP (larger). The pictures show as still images.

**Zone**:
One of the four numbered parts of Faceworm Nest, 1 to 4, each holding its own Treasure chests and Recommended routes. A Zone does not cut the map or move the camera; choosing one (or "all") only filters which Treasure chests and Recommended routes are shown.
_Avoid_: Stage, Map 1-4

**Treasure chest**:
A chest in Faceworm Nest that holds a reward, numbered by its Zone and order in it (such as 1.1 or 4.7), with a picture of where it stands. The list of chests shows each picture small; pressing it shows the picture large.
_Avoid_: Teasure, box (the 5th Anniversary's Chapter VI boxes are a different thing)

**Recommended route**:
A line drawn on the ground of Faceworm Nest from a Warp to a Treasure chest, belonging to one Zone.
_Avoid_: Guide path

**Warp**:
A way to move the player to another place, either in the same map or to another map: a portal the player walks onto, or an NPC the player talks to. It is recorded with where it stands, where it leads, and the NPC's name when it is an NPC.
_Avoid_: Portal, teleport

**Memorial Dungeon**:
An instanced dungeon that the game itself titles "Memorial Dungeon": Shrine of Memory (Project Lumina Episode 1, Thanatos), and for 2027 Airship Raid, Edda: Fall of Glast Heim, Sky Fortress: Vicious Mind and The Last Room. Faceworm Nest, Toy Factory and Jittlebug are ordinary instanced dungeons, not Memorial Dungeons.
_Avoid_: Instance, MD (alone)

**Episode guide**:
A Tool that walks the player through one Episode's story quest a step at a time, then its Daily quest and its Memorial Dungeon. Each step says only who to talk to and where, what to bring and where it drops, and what it gives; the story itself is left out. Every step stays readable ahead of time. The page remembers how far the player has come (the Reached step) in that browser, for every character alike, and the Daily quest shows as open only once the last step is done. Its Memorial Dungeon can be seen in the Map viewer, loaded only when asked for, without pins until positions are recorded. Each step can also open its own map in the Map viewer, one map at a time, pinned where its NPC stands, and, for a step that sends the player to collect items, the map where they are collected; a step whose NPC has no known position opens no map, and a map the site does not have yet is shown as not available. Monsters on the page are shown the same way as in the Triple Experience list. Project Lumina Episode 1 is the first.
_Avoid_: Quest page, event guide, Hint map (the guide, not the map, is what an Episode guide is about)

**Reached step**:
How far the player has come in an Episode's story quest: the steps are done in order, so ticking a step marks every step before it as done too, and unticking one undoes it and every step after it. No step is ever done while an earlier one is not.
_Avoid_: Checked steps, progress list

**Orrivane Shop**:
The trade NPC (Somchai, Ayothaya) that opens once Project Lumina Episode 1's story quest is done, where Orrivane Fragments from the Daily quest are traded up into Essence, Piece, Jewel, Orrivane Box and the Orrivane Crown of each job. It has its own page beside the Episode guide.
_Avoid_: Lumina Shop (alone), Lumina exchange

**Daily character**:
One character that does all of an Episode's Daily quests every day to collect Orrivane Fragments. A player may run several; since Fragments and Essence cannot leave the character that holds them, several Daily characters shorten only what is made from Pieces upward, and the character that trades for a Crown still makes its own Essence.
_Avoid_: Alt, ตัวรอง, account

**Crown enchant**:
Enchanting an Orrivane Crown at Elenor (Ayothaya): slot 4 first, then slot 3, each option starting at its lowest level and raised to a higher one, paid in Orrivane Fragments and Zeny. A reset clears both slots at once.
_Avoid_: BP option (that is BP equipment's), Orrivane enchant

**Crown random option**:
The two random bonuses (Option 1 and Option 2, each a stat between a minimum and a maximum) that an Orrivane Piece gives an Orrivane Crown at +11 or higher. It is not part of the Crown enchant.
_Avoid_: Random option (alone), Option roll (that is BP equipment's)

**Road Map**:
The server's published plan of what each quarter of a year brings, as announced by the game's operator and shown as one banner per item (Episodes, Memorial Dungeons, class updates, Season events, anniversary events), with a Battle Pass season named on some. It gives names and quarters, not details. The one the site follows is 2027's, 13 banners over Q1 to Q4.
_Avoid_: Schedule, patch plan

**Road Map entry**:
One banner of the Road Map. It is either a dungeon (a Memorial Dungeon) or something else, which the site shows by name and kind only.
_Avoid_: Roadmap item, update

**Road Map page**:
The Members-only Tool that shows how far the year has come and what is in it: the quarter the date falls in is marked, every quarter lists its Road Map entries, and pressing a dungeon's entry opens that dungeon's details (quarter, how to enter, level and party size, bosses, rewards, and whether it is out or waiting for the patch). A dungeon with no patch yet shows only its name and quarter, marked as waiting, and nothing is guessed; the three dungeons the game already has (Faceworm Nest, Toy Factory, Jittlebug) sit apart as already out, linking to their own guides. Whether an entry is out is set by hand when its patch comes; only the current quarter follows the date.
_Avoid_: Dungeon overview, dungeon list, Road Map summary

**MVP Hunter**:
The Tool at /mvp, in the Sidebar as "MVP Hunter", that lists the MVPs and Mini bosses found on ordinary maps (none from Endless Tower, Ghost Palace or other instances, and none from guild dungeons), each with its picture, name, Spawn map and Respawn window. The player picks MVP or Mini Boss, types a Death time and the page works out when the boss returns; the player can also ask for the Route from a main town. Both servers share one list and one set of times.
_Avoid_: MVP tracker, boss timer, MVP page

**Mini boss**:
A boss monster weaker than an MVP that also returns a set time after its death, such as Angeling, Ghostring or Mysteltainn. The MVP Hunter lists Mini bosses apart from MVPs. A map may hold several of the same Mini boss; the MVP Hunter still keeps one Death time for that map. Some Mini bosses, such as Owl Duke or Kasa, return within seconds instead: the MVP Hunter lists their Spawn maps and Routes, says they return at once, and takes no Death time for them.
_Avoid_: Mini, semi-boss, boss monster

**Spawn map**:
A map where an MVP or Mini boss appears, named as the game names it (such as moc_pryd04). A boss can have several, each with its own Respawn window and its own Death time.
_Avoid_: Boss map, location

**Respawn window**:
How long after its death an MVP or Mini boss returns, as a shortest and a longest wait in minutes (such as 60–70). With a Death time of 12:30 the boss returns between 13:30 and 13:40. Where a map holds some of a Mini boss that return at once and some that take longer, the window is written as "at most" the longer wait (such as at most 30 minutes). The values are kept by hand, since the game's files do not hold them; they follow RateMyServer's Renewal monster list. A few Spawn maps seen in this server's game but not on that list, such as Baphomet at gl_cas02, are added by hand.
_Avoid_: Cooldown (in docs), spawn time, respawn timer

**Death time**:
The time of day (Thailand time) at which the player saw an MVP or Mini boss die on one Spawn map, typed by the player into the MVP Hunter as hours and minutes only, or taken as "now" by one press; the page fills in the date itself (a time later than now means yesterday) and shows it with the time, as "today", "yesterday" or the date. It is remembered, date included, only in the player's own browser, and stays until the player removes it or types a new one: it is never hidden for being old. The page only works out the Respawn window from it: it never claims the boss is alive or dead.
_Avoid_: Kill time, time of death

**Queue**:
The "กำลังจับเวลา" list at the top of the MVP Hunter: every Spawn map that has a Death time, soonest Respawn window first. A Spawn map enters it when a Death time is set and leaves it when the player stops timing it or clears all.
_Avoid_: Tracked list, watchlist

**Memo**:
A short note of up to 100 characters that a player types for one Spawn map in the Queue, such as who is hunting it, shown on that map's row only. It stays when the Death time is reset with "ตายตอนนี้", goes when the map leaves the Queue, and is kept only on the player's own device.
_Avoid_: Comment, note, tag

**Spawn report**:
A note a player sends from a Spawn map in the MVP Hunter saying its data looks wrong: the boss does not appear on that map, the Respawn window is off, or the Route is wrong, with what the player saw in the game. Each report is saved in Supabase and read by the owner there; the sender only gets a thank-you. It limits each address to 5 reports per 10 minutes.
_Avoid_: Bug report, ticket, issue

**Report board**:
The dev-only page at /dev/mvp-reports where the owner reads the Spawn reports as ten sticky notes a page, filters them to open, fixed or all, and ticks a note as fixed (or open again) once the data has been corrected. Like the Comment draw it is in no menu, answers 404 on a production build, and opens only from this computer. Ticking a note changes only the note, never the boss data.
_Avoid_: Admin page, inbox

**Feedback board**:
The dev-only page at /dev/feedback, built like the Report board, where the owner reads the Feedback messages as ten sticky notes a page, filters them to unread, read or all, and ticks a message once read so it is clear which are still waiting. It has the same dev-only and this-computer-only limits, and a tab links it with the Report board.
_Avoid_: Admin page, inbox

**Name mask**:
The single switch at the top right of the Report board and the Feedback board that hides the sender's name on every note at once, so a screenshot of a board does not show who wrote. It starts off (names shown), is not remembered after a reload, and covers only the sender's name, not the boss, map or message; a hidden name is always the same five stars, and a note with no name is starred too, so a note with a name cannot be told from one without.
_Avoid_: Hide name button, privacy mode

**Route**:
The Warps to take, in order, from a main town the player chooses to a boss's Spawn map, using the fewest Warps; Kafra, ship and airship count as Warps. Where the game's own Warp list stops short of the Spawn map (a quest or a special NPC is needed), a hand-written note finishes the Route. A Gate Warp is taken only when it makes the Route shorter in Warps; when two Routes are as short, the one that costs less Zeny is taken. The step then names the choice to pick in the menu and its price.
_Avoid_: Path, directions, navigation

**Gate Warp**:
The NPC "Gate Warp (Dungeon)" in Morroc Ruins that sends the player straight to one of nine dungeons for 5,000 Zeny, at any time. Each choice in its menu is one Warp. The game's own Warp list does not know it, so its place, choices and price are kept by hand.
_Avoid_: Warp pillar, เสาวาป, dungeon warper

**GND**:
The map's ground file, holding the terrain's shape, light and the names of its ground pictures. It names the pictures but does not contain them.
_Avoid_: Ground map, terrain file

**GAT**:
The map's walkability file, saying for each cell whether a character can stand on it. Its cells are half the size of a GND cell.
_Avoid_: Collision map, walk map

**Scroll**:
A random item draw for one in-game event, such as Festa 2026, with a fixed list of Prizes. Each Row of a Roll draws one Prize from it. Players call one "ไข่" (egg), and the site offers every Scroll it knows, one at a time, through the Scroll picker.
_Avoid_: Gacha, case, box, egg (in code and docs; "ไข่" is only the players' word)

**Scroll picker**:
The dropdown at the top of the Random Scroll page for choosing which Scroll to simulate; the closed button and every row show the Scroll's picture, title and number of Prizes. It is always shown, even while the site holds a single Scroll, and the choice is kept in the page address so a link opens the same Scroll. Choosing another Scroll starts clean: the Roll history, the running Row count and any Announcement are cleared.
_Avoid_: Scroll menu, egg selector, card row

**Prize**:
One in-game item that a Scroll can give, with its name, picture, quantity per draw, Tier and drop rate in %. The rates are shown as the game publishes them and may not add up to 100%; a draw is weighted by their proportions either way.
_Avoid_: Reward, loot, drop

**Comment draw**:
A developer-only draw that picks winners among the Entrants of one post on the site's Facebook page, with the same spinning strip as a Scroll's Row. Each draw picks one Entrant, both servers share one pool, and an Entrant wins at most once. Every Entrant's card, on the strip and among the Winners, takes its server's colour: blue for Baphomet, yellow for Moonlight. It lives on its own page, not in the Scroll picker, and players never see it.
_Avoid_: Scroll, Facebook scroll, giveaway

**Draw screen**:
One of the two panels of the Comment draw page, meant to be shown to an audience: the draw's title, the current Award in large type, the spinning strip, the latest Winner and the Winners as cards. Its only controls are the Award box and the draw button, which waits until an Award is typed. Until the first draw the strip drifts slowly through the Entrants still in the pool, in a new random order each time the page opens; a draw spins for about 3 seconds and the strip then stays on the Winner until the next draw. Opening it folds the Draw settings away, and the other way round. Thai: ส่วนสุ่ม.
_Avoid_: Tab, stage, presentation mode, roller page

**Draw settings**:
The other panel of the Comment draw page, folded away while the Draw screen is open: fetching the post, pasting Facebook names, reviewing Held comments and Entrants, and copying or resetting the Winners. Thai: ส่วนตั้งค่า.
_Avoid_: Tab, admin, config page

**Entrant**:
One game character taking part in a Comment draw through a comment on the post: the Facebook name of whoever wrote it, and the character name, C-Code and server read from the comment's text. Facebook's data gives only the text, so the Facebook name comes from the developer pasting the post's comments as copied from Facebook, matched to each comment by its text. A C-Code counts once, and so does a Facebook name; on a repeat, the earliest comment with a C-Code is the one that counts (a chat comment without a C-Code is not a repeat). The developer may correct any Entrant's Facebook name, character name, C-Code or server, but an Entrant always has a Facebook name, a C-Code and a server (Baphomet or Moonlight). A server name the player clearly misspelled, such as "Balhomet", is read as the server they meant.
_Avoid_: Prize, commenter, participant, user

**Held comment**:
A comment of a Comment draw that is not an Entrant until the developer reviews it: it has no C-Code, names no server, has no Facebook name yet, repeats a C-Code (shown beside the first comment with it), or comes from a Facebook name that already commented (all of that person's comments shown together, with how many people this applies to). Until marked to count, it stays out of the draw. Thai: รอตรวจ.
_Avoid_: Rejected comment, invalid entry

**Winner**:
An Entrant drawn in a Comment draw, together with the Award it was drawn for. Winners are kept with the post's draw until the developer resets them, never drawn again, and can be copied as a list grouped by Award, in the order drawn (name, C-Code, server), to announce on the post.
_Avoid_: Prize, result

**Award**:
What a Winner of a Comment draw receives, typed by the developer as free text (such as "Costume Wings ×1") before each draw; a draw cannot start without one. It stays in place after a draw, so several Winners of the same Award are drawn one after another.
_Avoid_: Prize (that is a Scroll's), Anniversary reward, reward

**C-Code**:
The in-game code of a character, 6 or 7 digits, written like 186-253 or 0048-051. It is what tells one Entrant from another.
_Avoid_: ID, character code

**5th Anniversary page**:
The Tool that presents the 5th Anniversary event on a main page of six numbered sections (the Chapter map, the Recurring quests, the story guide, Reward & Exchange (a way into the Rewards page, and the Garantee Gacha slots), the World Fruit plan, and the Warp portals), headed by a Section nav, plus a separate Rewards page with a link back. It follows the project's orange-and-cream poster look in both Theme modes. Its floating and scrolling motion plays only when the player has not asked for reduced motion; the short Arrival effect and Signature effect play for everyone, as on every Tool.
_Avoid_: Landing page, event page

**Hero**:
The poster-style top block of the 5th Anniversary page: the event title, links to each section, and the Floating art.
_Avoid_: Banner, header (alone)

**Floating art**:
The decorative pictures (balloon, gift, ticket, coin, star, streamer, party hat, clouds) composed in one picture beside the Hero's title, floating and shifting as the page scrolls. They are the site's own drawings and carry no information. The same drawings also mark the cost and place in the Exchange notes and the Quest cards.
_Avoid_: Stickers, sprites

**Rewards page**:
The separate page of the 5th Anniversary Tool, at its own address, where the player exchanges for Anniversary rewards: server choice, Exchange notes, the rewards by Reward type, Picked rewards and their summary. The main page reaches it through a big Rewards card, and the page links back to the main page at its top and its bottom.
_Avoid_: Shop page, store

**Section nav**:
The row of buttons under the 5th Anniversary page's title, one per numbered section, saying how many main sections the page has and jumping to the one pressed. It sits in place at the top of the page, and once the player scrolls past it, it stays fixed just under the Navbar; scrolled back to the top it is in its own place again. The button of the section being read is filled in: the last section whose heading has reached the top of the screen, or the last one when the page is scrolled to its end; none is filled above the first section. Pressing a button scrolls smoothly (even for players who asked for reduced motion; the site's owner chose so) so the section's heading stops just under the bar; the steps of the "ทำตามลำดับนี้" flow do the same, each to its own place (Daily, Weekly and Dragon Cataclysm to their own cards).
_Avoid_: Table of contents, tabs, menu

**Guarantee machine**:
The 5th Anniversary's way to a sure rare item, shown beside the Rewards page in section 04 (Reward & Exchange). Each open of a 5th Anniversary Scroll gives one 5th Anniversary Coin; 250 Coins buy an Anniver Silver Key77 (one [Not For Sale] item of grade S) and 500 an Anniver Gold Key77 (grade SS), traded at the NPC Garantee Gacha in Invaded Prontera. Coins stop when the Scroll's sale ends on 25 November 2569. The two keys keep their own colour wherever they appear: yellow gold for the Gold Key (SS) and cool silver for the Silver Key (S), both apart from the page's orange. Section 04 shows it as a single animated slot machine on one big card that opens the Guarantee page; the Guarantee page, at /5thAnvs/guarantee, explains the Coins and keys and lets the player choose a server and a slot to see its items. Baphomet has Garantee Gacha V.1 to V.5 and Moonlight V.1; a slot shows its items in two groups, grade SS for the Gold Key and grade S for the Silver Key, each item a card with its picture and name that opens its Item card; a slot whose items are not entered yet says it is being collected. A search bar above them, with a choice of all, Gold only or Silver only, filters the groups at once by part of the item name, ignoring upper/lower case, and shows how many matched out of the total in each group; it is cleared when the player changes server or slot.
_Avoid_: Pity, guarantee gacha (alone)

**Garantee Gacha**:
One slot of the Guarantee machine, named as the game spells it: "Garantee Gacha V.1", V.2 and so on. Each has its own list of items that a key can be traded for. Drawn as a slot machine from its own .spr and .act files, played in a loop.
_Avoid_: Slot (alone), gacha machine

**Warp portal**:
The NPC Warp Portal that stands in each of six main towns (Izlude, Payon, Alberta, Geffen, Morroc, Prontera, in Chapter order) and takes the player into the event's map. Players of LV 1 to 99 Class 1 and 2 use it free; High Class, Extend and Awakened players pay 5,000 Zeny per use. Section 06 of the 5th Anniversary page shows the six on a picture of the continent, cut down to the area around them, each town named in a tag above it, where only these towns can be chosen: pointing at one lifts it, and pressing it opens that town's black map with a pin on the NPC (the Location window). A town whose map files are not on the site yet says so and gives the coordinate in words.
_Avoid_: Portal (alone), teleport, warper

**Chapter map**:
The start of the 5th Anniversary page: one drawn continent split into six regions that share their borders, one per town, in two rows: I II III over IV V VI. Each region has its own colour and emblem (or a "?" while its Chapter is hidden). Pointing at a region (or tapping or focusing it) lifts it and opens its Chapter; clicking it opens the Chapter quest in a window. The Hero and the older Event info sections are kept aside to return later. It is different from the Map viewer, which shows a game map in 3D.
_Avoid_: World map, Map viewer

**Location window**:
The window a player gets by pressing a map coordinate such as prt_q 156 188: the game map in 3D with a pin and a pulsing ring on that spot, the camera flown over it. A Chapter's box coordinates can also be opened all at once: every pin is numbered, and buttons fly to one of them or take them all in. It shows no walkable overlay. If the map's files are not on the site yet, it says so and gives the coordinate in words.
_Avoid_: Map popup, minimap

**Chapter quest**:
The quest of one Chapter, as the game words it: what kind of quest it is (kill, collect, answer questions, find boxes), its Quest tasks, and where it ends. Chapter VI lists the six coordinates of its boxes. The game's own title of a Chapter quest can differ from the story title shown on the map.
_Avoid_: Mission, chapter task

**Quest task**:
One thing a quest asks the player to do: kill a monster, collect an item, answer questions, or find a place, with how many and, for items, which monster drops it.
_Avoid_: Objective, step

**Recurring quests**:
The Daily and Weekly quests of the event side by side, and the World quest on its own row below, all under the Chapter map. Daily quests must be reported again after one day. The World quest is two linked quests, followed by its Side Quests. Dragon Cataclysm is a personal hunt of 50 Hydrolancer, once every four days, that pays Black Soul and Jam Pancake. The World Event adds up every Dragon Cataclysm quest handed in by the whole server; at 555, 5,555 and 55,555 every player gets a reward (the Buffer User, then World Fruit and Echo Stone every day).

**Side Quest**:
A personal quest of the World quest that stands apart from Dragon Cataclysm and the World Event: it is not handed in to the server's count. The game names them "Side Quest 5th - …" and each has a Cooldown quest that says when it can be taken again. There are two kinds, as the official Part 2 page gives them (it overrides what was first read from the game files): World Fruit (Elf Kid; costs 555,555 Zeny per roll, one random quest a day, either kill 25 Dolomedes in dic_fild01 / dic_fild02 or 25 Pinguicula in spl_fild02; again after 04:00; pays 50 World Fruit and 30 Echo Stone) and Mutant Dragon (needs Chapter V, from Dragon Seal Stone; kill 1 Wicked Blue Mutant Dragon in Bossnia F1 - F4; again after 4 days at 04:00; pays 50 Black Soul, tradable and 1 : 1 for World Fruit; the page also says it counts with Hydrolancer toward the World Reward, which is not confirmed in the game). Their pay counts in the World Fruit plan's totals (the World Fruit quest as 50 a day with no Chapter needed, because the page names no condition beyond its Zeny; the Mutant Dragon as 50 Black Soul every 4 days after Chapter V). Where the World Fruit quest is taken is not on the page.
_Avoid_: Side quests (lower case, as a group name), Cooldown quest (that is the waiting period, not a second quest)

**Chapter**:
One of the six story parts of the 5th Anniversary event, one per town, numbered I to VI. Each has an English name, a Thai name, a short passage and a closing line. A Chapter whose picture is not revealed yet shows a "?" box.
_Avoid_: Stage, episode, Quest

**Event info section**:
A titled block of the 5th Anniversary page that explains one part of the event. The Chapters of the six towns (Izlude, Payon, Alberta, Geffen, Morroc, Prontera) are stops along a zigzag path, one card each; the Daily, Weekly and World Quests are three big coloured cards. They show "collecting data" until the content is entered.
_Avoid_: Panel, tab

**Anniversary reward**:
One in-game item given for the 5th Anniversary event. Each server (Baphomet, Moonlight) has its own set, shown on its own tab of the 5th Anniversary page, grouped by Reward type. Its name, picture and Item card come from that server's reward data. Thai: ของรางวัลฉลองครบรอบ.
_Avoid_: Prize (that is a Scroll's), loot, drop, Item Reward

**Reward type**:
The section an Anniversary reward is shown in, named the same in its heading and in the Reward type links. Phase 1 has two, read from the item's own "ประเภท" line: Header Gear (headgear and helms) or Accessory (everything else). Phase 2 has one, Ancient Weapon, and the Gacha Event has three, its slots as the official table groups them: Header Middle (the table's "Middle"), Garment and Shoes. Which Phase a type belongs to is told by the notice above that Phase, not by the type's name. A type with no rewards is hidden, and so is its link.
_Avoid_: Category, slot

**Exchange notes**:
The three things a player must know before exchanging for an Anniversary reward: it costs one [NFS] Gacha Ticket and 1,000,000 Zeny per exchange, and it is done at the NPC Dr.Time in Invaded Prontera (prt_q 139 182). They are the same for both servers and shown as Phase 1's notice, above its rewards, like the notices of Phase 2 and the Gacha Event. They describe the first (Phase 1) rewards only: the Part 2 exchanges are done at a different NPC, Young Man (prt_q 144 177), as the official Part 2 page states in its shared exchange conditions for both of its lists.
_Avoid_: Requirements, instructions

**Exchange cost**:
What one exchange of an Anniversary reward costs: one [NFS] Gacha Ticket and 1,000,000 Zeny, the same for every Phase 1 and Phase 2 reward. The player chooses which reward to exchange for; it is not random. The Gacha Event's items cost double (see below); the Picked reward summary adds each item at its own batch's price.
_Avoid_: Price, gacha rate

**Phase 1 / Phase 2 rewards**:
The two batches of Anniversary rewards. Phase 1 is the set already on the 5th Anniversary page (Header Gear and Accessory, exchanged at NPC Dr.Time). Phase 2 is the Ancient Weapon Set (33 weapons and Ancient Hero Boots) that the official Part 2 page adds on 2 December 2026, the same list for both servers: the same Exchange cost (one [NFS] Gacha Ticket and 1,000,000 Zeny) but exchanged at NPC Young Man (prt_q 144 177). The 5th Anniversary page shows each batch under the one before it, with its own notice of cost and NPC, and its items can be picked like Phase 1's.
_Avoid_: Part 2 rewards (Part 2 is the official name of the whole update, see Part 2 update)

**Gacha Event**:
The second exchange of the 5th Anniversary's Part 2 ("5th Anniversary Gacha Event"), on Baphomet only and at the NPC Young Man (prt_q 144 177, named once for the whole Part 2 page, not by the Gacha Event itself): 2 [NFS] Gacha Tickets and 2,000,000 Zeny per exchange, for 28 equipment items: 10 Middle, 16 Garment and 2 Shoes (the official page's header also names Lower and Shield, but its table has none). The 5th Anniversary page shows it under Phase 2 on the Baphomet tab, with its own cost notice, and its items can be picked; their price (2 Tickets and 2,000,000 Zeny each) is counted per item in the Picked reward summary.
_Avoid_: Gacha (that is the Guarantee Gacha), Ancient Weapon Set (the official page's name for the event)

**Part 2 update**:
What the official Part 2 page (2 December 2026 12:00 to 13 January 2027 05:59) changed or added in the middle of the 5th Anniversary event: the Marin form's times, the VIP Black Card and World Fruit shop additions, the Fairy Jumping Event, [Event] monster spawns and HP, and the Wicked Blue Mutant Dragon. The 5th Anniversary page shows it as one card at the top of section 03; the event's overall period (28 October 2026 to 13 January 2027) is unchanged.

**Picked reward**:
An Anniversary reward the player has added on the 5th Anniversary page to see what the whole set would cost. A reward can be picked more than once, each pick being one more exchange. A bar at the bottom of the screen shows the running total and which server it is for, and a Summary opens a window listing each picked reward with its count and the total Exchange cost. Each server keeps its own picks: switching server shows that server's picks and leaves the other's as they were until the page is left. Nothing is bought or saved.
_Avoid_: Cart, selection, order

**Server choice**:
The first step of the Rewards page: Baphomet or Moonlight, Baphomet every time the page opens. It stays at the top of the screen while the player scrolls, with a row of Reward type links under it that jump to a type and mark the one being read. Switching server shows that server's Anniversary rewards from the start of the list.
_Avoid_: Server tab, server filter

**Reward search**:
The search box each Reward type has beside its title. It filters that type's Anniversary rewards while the player types, by part of the item name and ignoring upper/lower case, and shows how many matched out of the total. It is cleared when the player switches server.
_Avoid_: Filter, global search

**Tier**:
The rarity grade of a Prize, from rarest to commonest: SSR, SR, R, A, B, C, E. Each Tier has its own colour; R is violet because the theme has no spare colour for it.
_Avoid_: Rank, grade, rarity

**Roll**:
One press of the draw button, which spins every Row together at the chosen speed (Fast, 3 seconds, or Normal, 5 seconds) and gives one Prize per Row.
_Avoid_: Spin (alone), pull, open

**Row**:
One strip of a Roll that slides and stops on one Prize. A Roll has 1, 5, 10, 20, 50, 100, 500 or 1000 Rows, each drawn independently of the others. At most 10 Rows are shown at once; a bigger Roll runs on its own in rounds of 10 until every Row is drawn.
_Avoid_: Reel, lane, line

**Roll history**:
The Prizes drawn since the player opened the page, grouped into one line per Prize with how many times it came up, rarest first (lowest drop rate on top). It is cleared when the player leaves or reloads the page.
_Avoid_: Log, record

**Announcement**:
The congratulation card shown when a Prize flagged for it is drawn, naming the Prize and its running Row number since the page opened (for example Row 8,253, counted across every Roll). It floats at the top-right under the Navbar, newest on top, and stays until the player closes it.
_Avoid_: Popup, banner, notification

**Theme mode**:
The visual mode the player has chosen: light or dark. Light is the default until the player picks one.
_Avoid_: Color scheme, skin

**Navigation feedback**:
What the Shell shows while moving from one Tool to another, so the site never looks frozen: the Skeleton of the Tool being opened takes the content's place under the Navbar, with a label naming that Tool. A Tool that arrives almost at once shows nothing. It is easy to notice, takes no clicks while it is up, and stays until the new Tool arrives, however long that is; it never gives up and returns to the Tool being left. The new Tool opens at its top, however far down the one being left was, also after Back or Forward; only a link to a particular place on a Tool opens there.
_Avoid_: Loader, spinner, loading screen

**To top button**:
The round arrow at the bottom right of every Tool, shown once the player has scrolled some way down; pressing it takes the content back to the top in one short move, even for a player whose device asks for less motion. Where a Tool keeps a bar of its own along the bottom, the button sits above it.
_Avoid_: Scroll to top, back-to-top button

**Arrival effect**:
The short effect a Tool plays once as it appears, the same hi-tech language on every Tool: a light line sweeps across, the heading locks in (an English heading runs through characters, a Thai one slides in) and the blocks of the page come in one after another. It waits while the whole page is still a Skeleton; where only a part of the page is waiting, that part comes in when it arrives. Moving from one Tool to another plays all of it, after the Navigation feedback; on a page opened straight from a link the blocks already on screen are left as they are, and only what takes the place of a Skeleton comes in. It plays even for a player whose device asks for less motion. A Tool with a poster look of its own (5th Anniversary, Monster x3) wears it in its own colour and more lightly, with its heading left alone. The home page and MUAD have entrances of their own instead; owner-only pages, developer pages and pages in no menu have none. Moving between the two parts of the Status & Skill simulator is not an arrival.
_Avoid_: Page transition, intro, splash

**Skeleton**:
The empty shape of a Tool, shown while the player really is waiting for it; it is never held up just to be seen. While a Tool waits for its own content the Skeleton is laid out like that Tool; during Navigation feedback it is one of a few shapes, one for each kind of Tool (calculator, grid of cards, guide with a map, list, form). A light keeps crossing it until the content arrives, even for a player whose device asks for less motion, so a waiting page never looks stuck.
_Avoid_: Placeholder page, spinner (that is the small turning ring)

**Signature effect**:
The one effect a Tool has of its own beside the Arrival effect, suited to what the player does there (such as a newly timed boss shooting into the MVP Hunter's Queue). It is never part of a picture the player saves.
_Avoid_: Easter egg, animation (alone)

**Asset host**:
The separate address that serves the site's heavy static files (monster pictures, minimaps, sprites, maps) so the Shell and Tools do not carry them. Every picture of that kind is asked for through it; when none is set, they come from the site itself.
_Avoid_: CDN, image server, bucket

**Member**:
A player the owner has invited to use the Members' entrance of Patch Convert. Only the owner can make a Member; nobody can sign up on their own. A Member who has finished setting up (see Invite) has a username, a password, and the email the invite went to. A Member stays signed in on a device while they keep using the site, but for at most 30 days from signing in; after that they must sign in again, however recently they visited.
_Avoid_: User, account holder, subscriber

**YouTube member**:
A viewer who pays for a membership level on the หมากัดหมวด YouTube channel. Not the same as a Member: a YouTube member of any level is entitled to be invited by the owner, and is then a Member too. The owner suspends that Member once the YouTube membership has ended. The levels are หมาน้อย, whose mascot is a Chihuahua puppy in a graduation cap and glasses, and จ่าฝูง; the police dog of the logo stands for the channel itself, not for a level.
_Avoid_: Member (alone, for the YouTube kind), subscriber

**Invite**:
The owner's act of adding a Member by email. The Member gets an email with a link, opens it, and chooses a username and a password; until then they are not yet a Member who can sign in. The same email link kind is used when a Member forgets the password and asks for a new one.
_Avoid_: Registration, sign-up

**Member sign-in**:
The page at /member/login where a Member enters username and password (after the Human check); it also offers "forgot password", which asks for the Member's email (also after the Human check) and emails a link to choose a new one. A signed-in Member sees Patch Convert's content without any Patch key or Member key; players who have never signed in keep seeing the key gate there. Signing in takes the Member to the home page. A Member who opens Patch Convert after their sign-in has expired is told "Session expired" and sent to the sign-in page, and after signing in again returns to Patch Convert. A Member who is already signed in and opens the sign-in page is sent to the home page. The way in is the Account area's button, not a Sidebar tile, and the pages are kept out of search engines. A Member who was suspended or removed is cut off when the device next renews its session (within the hour by default), not at the moment the owner acts.
_Avoid_: Login page, authentication

**Account area**:
The place at the far right of the Navbar (compact) and in the Sidebar's head (full) that shows whether a Member is signed in, in one of two states. Where a Member is signed in on that device it shows their username and a sign-out button (icon-only in the Navbar, labelled in the Sidebar). Where nobody is signed in it shows an "เข้าสู่ระบบ" button that opens Member sign-in and, after signing in, brings the visitor back to the page they were on (from the home page it just goes home). It shows nothing until the device has been looked at, so a signed-in Member never sees the button flash, and nothing on the Member pages themselves. Which state to show is decided on the device from the stored session; showing the button asks the server nothing.
_Avoid_: Profile, account menu, dashboard

**Human check**:
The Cloudflare Turnstile test on Member sign-in and "forgot password": usually invisible, a tick box only when the visitor looks like a bot. The server checks it before it looks anything up or sends any email, so a bot without a passed check costs no database work, and when the check cannot be confirmed the request is refused. The owner's Member admin page does not use it (it has its own password).
_Avoid_: Captcha, bot check

**Username**:
The name a Member chooses when they finish their Invite: lowercase English letters, digits and underscore, 3 to 20 characters, never the same as another Member's name when capitals are ignored, and not changeable by the Member. Signing in uses it together with the password.
_Avoid_: Nickname, handle, login name

**Member admin page**:
The owner-only page, in no menu and kept out of search engines, protected by an admin password separate from the Bot key page's, where the owner invites a Member by email, sees the list of Members (email, username, date joined) and removes or suspends one. For someone who has not finished their Invite the owner can send the email again; if they had already opened the first link, the email sent is a new-password link, which leads to the same setting up. A Member removed here can no longer sign in; the Member key does not change when this happens.
_Avoid_: Admin panel, user manager

**Awakening quest**:
The game's quest chain "ปลดผนึกแห่งพลัง" (Unlocking the Seal) that turns a High Class character at Base level 99 and Job level 70 into its Awakened job. It is done in order, one Stone per part: the Stone of Light (finding the right light of five in the Glast Heim church), the Stone of Darkness (a Monster Hunt in Odin Temple), the Stone of Wisdom (the Wisdom quiz) and the Stone of Spirit (an MVP Hunt of one MVP the game picks at random), then the Lost Ancient Record and Zeny are handed to The Forgotten Sage. For now the guide to it is for Members only, like the Monster database; a player who is not signed in as a Member cannot open it.
_Avoid_: Awake, Awaken event, Unlocking the Seal event

**Light set**:
One of the two sets of five lights in the Glast Heim church that the Stone of Light part may give a player (drawn at random by the game). Players call them the red team and the blue team (ทีมแดง, ทีมน้ำเงิน), after the colour of the numbers on the lights. The five lights of a set are visited in their numbered order, and only the next one matters at any time.
_Avoid_: Light route, จุดแสง (alone)

**Wisdom quiz**:
The Awakening quest's question part, answered to the Wisdom Book NPC. Each try costs one Darkness Essence; a score too low means gathering another Essence and trying again. Each Quiz try shows Wisdom pages one at a time (how many is not known for sure, so the guide does not assume a number); for each the player answers "อ่าน" when it has not been shown earlier in that Quiz try and "..." when it has, within about 15 seconds or it is missed. A wrong answer wastes the Essence (about 50 baht), so the guide answers only when it is sure and otherwise asks the player to compare the two pages.
_Avoid_: Quiz event, ตอบคำถาม (alone)

**Quiz try**:
One go at the Wisdom quiz, paid with one Darkness Essence: a run of Wisdom pages (their number is not known for sure), some of which may repeat within it. The guide does not know when the game ends one: a page that comes more than a minute after the last one starts a new Quiz try (pages of one try come within about 15 seconds of each other), and the player can also start one by hand. Whether a page repeats is judged only against the pages earlier in the same Quiz try, never against other tries or other players. Not a Round, which belongs to Monster x3.
_Avoid_: Round, รอบ (alone), attempt

**Wisdom page**:
One sentence the Wisdom Book shows in a Quiz try. Every page reads "คำพยากรณ์ของเจ้าคือ", then its prophecy, then the question "ต้องการที่อ่านมันหรือไม่"; only the prophecy tells one page from another. The game draws them from a pool of its own whose size is not published; the site gathers the Wisdom pages players paste to learn that pool. A pasted page is only kept in the player's browser until the player checks the readings (correcting or leaving out a wrong one) and saves them; a page already gathered (92% alike or more) is only counted again, never added twice.
_Avoid_: Question, คำถาม (alone)

**Rune exception**:
A temporary rule of the Wisdom quiz that works around a bug in the game: when a Quiz try has had four pages answered "อ่าน" and the next Wisdom page's prophecy is about the ancient rune city ("เมืองรูนโบราณ", each of its words read loosely, since a picture is often misread), the answer is always "...", whatever the usual rule says. The guide shows it in red, says it is a new requirement caused by the bug, and still says what the usual rule would have answered. A page about the ancient rune city anywhere else in the try follows the usual rule. The page still counts as new or repeated by the usual rule for the pages after it. It lasts until the game fixes the bug.
Thai: ข้อยกเว้นรูนโบราณ
_Avoid_: Rune rule, บัคข้อ 5

**Seal**:
The picture at the head of the Awakening quest guide that shows how far the player has come: a rune circle round a sealed orb, with the four Stones orbiting it. A Stone shines in its own colour once its part is done, the Stone being worked on glows faintly, and with every part done the seal is shown broken open. Pressing a Stone opens its part.
_Avoid_: Hero, 3D banner, progress orb
