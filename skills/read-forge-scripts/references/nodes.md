# What nodes do that their names don't say

## Lists

- List positions count from 1.
- Add Object To List and Remove Object From List give back a **new** list. Set the variable to it, or nothing changes.
- Combine Object Lists is the exception. While Combine to First List is on, which is usual, it changes list A itself.
- An object list keeps each object once. A generic list drops equal items unless Allow Duplicates is on.
- An Object List node holds 4 objects. Longer ones are several, joined by Combine Object Lists.
- Get Object at Index past the end gives an empty object. Test it with Get Is Valid Object.
- A cast to the wrong type gives nothing.

## Copies of objects

| Made with | Keeps its Forge settings | Fires the placed object's events |
| --- | --- | --- |
| Spawn Object | It's the same object, made again where it was placed | yes |
| Spawn Mode Object | yes | the source's |
| Clone Object | no | no |

Spawn Object on an object that's there deletes it and makes it again.

## Traits

- Declare Trait Set makes a named set as the script loads. It can't change after that.
- It's found by name in every brain.
- A set applied immediately stays through death and the end of a round until something removes it.

## Nav markers

- A plain Nav Marker belongs to its brain. Nav Marker (Global) is for every brain.
- They start off, and every round end turns them off.
- Nothing detaches one from an object. Delete the object.

## Menus

- A menu is made by Declare Menu Variable's Initial Value.
- Each wire from a Menu Item node makes a separate item. Store an item in a Menu Item variable to use it twice.
- A change to an item shows the next time Show Menu To Player runs.
- Remove Menu Item At Index counts in the order items were added. Remove Menu Item At Menu Index goes by the slot.
- Set Menu Variable copies the items. It doesn't swap the menu.
- A menu doesn't close by itself after a pick. Show Menu To Player with Visible off closes it.

## Movement

- Translate, Rotate and Move Object To Transform round their time up to whole seconds. Wait For N Seconds takes fractions.
- A new move on an object cancels the one it's making.
- A move goes in a straight line, and turns the short way round.
- An object attached to another doesn't move by itself.

## Sound and screen

- Each player hears one music track. A new one replaces it.
- A splash shows for at least 2.5 seconds. At 60 seconds or longer it never goes away.

## AI

- On AI Unit Killed fires only for AI in a squad.
- In Combine Squad Overrides, A wins over B, then C, then D.

## Numbers

- Forge stops typed numbers at 10,000. A larger one has to be worked out, such as 10,000 × 4.
- Many inputs have a smallest and largest value that count only for typed numbers. A wired value gets past them.
- Whole numbers are exact up to 16,777,216.

## What a round end resets

It turns off nav markers, deletes menus from the screen and removes objective banners, and it unblocks respawns. Everything else
carries on: variables, stopwatches, traits, AI and lists. Declares don't run again.
