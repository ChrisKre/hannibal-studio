# Proposal: one order for an encounter

**Status: open.** Workshop of 28 December 2026, asked for by the owner. Nothing here is decided or built in the studio. The clip and the pictures come from a trial in a throw-away copy ([evidence](evidence/README.md)).

## The idea

Today a fight is written step by step: the big fight at the Rhône needs 17 steps. Proposal: **the agent or the owner says who meets whom, and the studio works out the steps.** An encounter has

1. **who**: two or more units, of any kind and size, and a rampart or wall if there is one;
2. **from which side**: front, left, right or rear;
3. **two moments of the story**: when they first touch, and who breaks when. Both hang on words of the narration;
4. **a version number**: the same number gives the same film, another number another fight.

The agent would write it like this. The names of the fields are not settled.

```json
{ "id": "am-ufer", "version": 7,
  "meet": [
    { "units": ["hanno"], "on": ["gallier"], "from": "rear", "contact": "von-hinten +24" },
    { "units": ["vorhut"], "on": ["gallier"], "from": "front", "contact": "von-hinten +30" }
  ],
  "ends": [{ "units": ["gallier"], "at": "von-hinten +69", "how": "flee" }],
  "facts": ["gauls-caught-from-behind"], "assume": "How many units, where they stand, who falls." }
```

The units stay things of their own. Each can be selected and changed by hand, and what is set by hand wins over what is worked out.

## 1. The story fixes the moments, never the pace

The trial reckons backwards from the first touch: way divided by pace gives the second at which a unit must set off. When the voice is longer or shorter, only the time of holding stretches. When a unit cannot be there in time, the check says so ("needs 14 s, cannot be there at 34 s"). In the first draft of the trial it caught 22 units, because the troops had been placed too far apart.

## 2. Who meets whom

![Left foot against foot, right horse that has ridden off to strike again](evidence/foot-and-horse.jpg)

| Pair | What the viewer sees | Tried | Rests on |
|---|---|---|---|
| Foot against foot | The line holds and bends, gives ground and wins it back | yes | the tempo decided on 27 December |
| Horse against horse | A fast clash of 5 to 8 seconds, both ride off, gather, strike again | yes | Polybius and Livy call Cannae's fight of the horse unusual because nobody wheeled and came back (fact `cannae-cavalry-fight-on-foot`). So wheeling was the usual way; at Cannae the riders grapple and dismount |
| Horse against foot, flank or rear | It drives in; the blocks nearest to it turn round | yes | fact `hasdrubal-turns-on-the-rear`: squadron after squadron, at many points |
| Horse against the front of foot | It should shy away and circle, not ride in | no | no fact yet; needs reading |
| Light troops and slingers | Throw, turn away, come back; never stand in a line | no | [#421](https://github.com/ChrisKre/hannibal-studio/issues/421) |
| Elephants | Drive in; may turn on their own side | no | fact `zama-elephants-turn` |

Whoever rides off and returns in a certain battle does so by a fact or by `assume`.

## 3. From which side

![Horse from the flank, horse from the rear, foot from both sides](evidence/sides.jpg)

Today an attack on a line always goes to its front, whatever side the attacker comes from. The trial adds left, right and rear. The attacker goes round the corner instead of through his foe, the blocks near him turn to him, and the rest keep facing front. When a unit breaks, it flees to where nobody presses on it. Three attackers at once work; a closed ring as at Cannae (`romans-circle-shrinks`) has not been tried.

## 4. More than two, one after the other

![Right: the horse has broken one unit and goes on to the next. Left: a reserve strikes the other side in the flank](evidence/chain.jpg)

One order of eight units: three pairs of foot meet, horse breaks the right unit and turns on its neighbour, and a reserve comes in on the other side. **What a unit has lost stays lost** within a battle. From one battle to the next it would have to be carried over; today each battle states its own number of blocks.

## 5. A structure is one of the things that meet

![A manned rampart is stormed](evidence/rampart.jpg)

The rampart is raised ground, as decided on 28 December. The defenders go up at the first order; the attackers get the same order as against a unit. A wood (hiding, breaking out of it), a river bank, a gate, a breach and a narrow way would be the next kinds. None was tried here; the narrow way was built for the Alps.

## 6. How much differs from version to version

![The same order, versions 1, 2 and 3, 16 seconds after the first touch](evidence/three-versions.jpg)

| May differ | Never differs |
|---|---|
| Which unit arrives first, by up to 1.6 seconds | Who meets whom, and from where |
| Where the line bends, how often and how far it sways | When they first touch (the first unit), when a side breaks |
| Where along the front blocks fall, and in which bouts | How many blocks fall |
| At which end the flight begins, and the way out | Who wins |

Twelve versions of one order, compared in threes: the front lines lie 1.0 to 1.6 blocks apart on average, at the closest moment 0.2. Two fights with the same number lie 0.0 apart. What reads from 4 km is the large: which unit gives way first, a line that bends, where the flight goes. Small unrest of single blocks hardly shows; the editor workshop found the same on a fight of its own. The owner's eye decides whether that is enough. **Once a film is approved, its numbers stay.**

## 7. What else belongs to it

| Question | Proposal |
|---|---|
| A neighbour breaks | The units beside it do **not** follow by themselves: that would be an invented event. The agent may order it |
| Two fights at once | One leads, and the camera and the sound follow it; the other goes on quietly |
| Meetings without a fight | Reinforce, relieve, take in fugitives, surrender, talk, break out of hiding: same form of order, each built when an episode needs it. Reinforce and relieve were tried on 27 December |
| Hannibal | His portrait and guard are never pushed or struck by themselves. He moves only by an order of his own |
| Tiredness | Not shown. It would need a sign of its own, and no source measures it |
| Campaign map | No fight there. Armies meet, a sign marks the battle, and the film goes to the battle scene |
| Sound | Horse and foot need clashes of their own; today every fight has the same one |
| An encounter made again by the agent | What the owner has locked stays; the rest is worked out around it |

## 8. Curves, turning round, and from the march into the fight

![Above an army of three units in a bend, below two units swinging into their attack; left today, right the trial](evidence/curves.jpg)

The owner found curves "a bit clunky" and wants the change from marching to fighting to be seamless (notes of 28 December). The causes in today's code: every unit spins on its own middle while it slides sideways to its goal, so neighbours form steps and overlap; a march ends in a halt before the attack begins; and a whole front lands in one instant. The trial does this instead:

| Moment | Proposal | Tried |
|---|---|---|
| Turning round | Every block turns on its own place, and the last rank becomes the first. No unit swings round as a whole | yes |
| Into the fight | March and attack are one movement without a halt. The pace rises from walk to charge only over the last 5 to 6 block lengths | yes |
| First touch | One file after another meets the foe, within about 2.6 seconds. The line that is struck gives a good half block length and comes back | yes |

### How it takes the bend is a choice

The owner, on the curves in the editor's wireframe (28 December): it depends on the manoeuvre; it must be possible to say precisely and easily how a curve is marched, perhaps from a menu. So a march gets a field for it, and it may change at a point of the way. The same choice is one word for the agent and one entry in the editor's menu.

![The same bend taken in four ways](evidence/four-ways.jpg)

| On screen | What the viewer sees | Good for | Limit found in the trial |
|---|---|---|---|
| Automatisch | The studio picks one of the four from the way and the width of the line | the usual case | rule not tried |
| Als Reihe schwenken | The whole army turns as one line; the outer end walks the longest way | a wide field, coming on for a battle | the bend needs a radius of half the line plus 2.5 block lengths; if it is tighter, the check should say so |
| Hintereinander | The units go one behind the other and form their line again at the end | long, narrow or winding ways | the last unit arrives about 15 seconds after the first; before a fight this time must be there |
| Front behalten | The army shifts and looks the same way all along | a short way sideways, near the enemy | on a long way it looks like sliding |
| Jede für sich | Every unit takes the bend for itself, the places stay | loose troops, horse | needs gaps of about half a unit, otherwise the corners overlap |
| Kehrt | Turning round on the spot | going back | none |

How tight the bend is follows from the drawn way; a second setting for it is not needed at first. Which way a real army marched in a certain battle is a claim like any other: a fact, or `assume`.

The speeds stay those of `data/battle-tempo.json`. A formation changed before contact is an event of its own, with a fact or `assume`. Known fault of the trial: at the inner end of a tight bend a few blocks of the last rank trail behind for some seconds.

## Order of building

1. The movement of section 8, and unit against unit with four sides and versions; then the two Rhône fights rewritten as orders, as a test.
2. Ramparts and walls ([#526](https://github.com/ChrisKre/hannibal-studio/issues/526)) with the first episode that needs one.
3. Light troops, elephants and the closed ring with the Trebia and Cannae ([#303](https://github.com/ChrisKre/hannibal-studio/issues/303), [#304](https://github.com/ChrisKre/hannibal-studio/issues/304), [#421](https://github.com/ChrisKre/hannibal-studio/issues/421)).

The editor side (drawing a path, dropping a unit on another) belongs to the editor.

## What it needs in the code

- A new file that turns an order into the steps that exist. The fight engine, the tempo and the dying stay.
- In `src/scene/battle.ts`: a `side` for an attack, a `version` for a battle, and the place along the front for losses and flight. A unit follows a leading point that always goes where it looks, and units side by side share one. A march gets the field for how it takes a bend. Without a version everything stays exactly as it is today, with a test that shows it.
- The check refuses an encounter without a fact or `assume`, a unit that cannot arrive in time, and losses at a place without a foe.
