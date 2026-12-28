---
name: read-forge-scripts
description: How Halo Infinite Forge scripts (node graphs, Script Brains, Mode Brains) work, so you can read, explain and debug one correctly. Covers execution and data, variables and scope, custom events, stopwatches, lists, rounds, limits and known bugs. Use whenever you read or answer questions about a Forge script.
---

# Read Forge scripts

A script is node graphs in **brains**. A Script Brain is an object on a map. A Mode Brain belongs to a game mode and runs beside
whichever map is played. A brain holds at most 128 nodes and 512 wires, so big scripts are split over several.

For symptoms and their causes, read [references/troubleshooting.md](references/troubleshooting.md). For lists, copies of objects,
menus, nav markers, AI and movement, read [references/nodes.md](references/nodes.md).

## Four kinds of node

- **Events** start something: On Player Killed, On Round Start, Every N Seconds.
- **Actions** do something when an execution wire reaches them, then pass it on. One that no event leads to never runs, and the
  brain won't build.
- **Data** nodes work out a value when another node reads them. They have no execution pins.
- **Declare** nodes run once as the script loads, before any event.

An execution output takes one wire, and so does every input. A data output can go to many places.

## How a value moves

**A data node is worked out again every time something reads it.** `Add(Get kills, 1)` doesn't change `kills`. Only Set, Increment
and Toggle do. If one `Add(Get kills, 1)` feeds a Set and then a Print, the Print shows one more than was stored.

**Each wire asks again.** A Random node wired to two places gives two different numbers.

**An event's or action's outputs exist only in its own string.** On Player Killed's Killed Player can't be used by nodes that
another event starts. To keep a value, store it in a variable or send it with a custom event.

**A loop's outputs exist only in the loop's body.** Current Object is empty on On Loop Complete.

## Variables

A variable is its **name, scope and type together**. A Get with another scope or type is a different variable, even when the name
is the same.

| Scope | One value for |
| --- | --- |
| Local | one brain |
| Global | the whole game, in every brain |
| Object | each object, player or vehicle. Every Get and Set needs that object wired to Object |

- One Declare is enough. A second one in the same scope does nothing useful.
- A Declare's Initial Value has to be fixed. It can't come from a variable or an event.
- **With no Initial Value a variable holds nothing, not 0 or false.** Increment and Toggle do nothing to it. Add, Subtract and
  Round To Whole Number stop the script. Compare and Branch take it as false. Multiply and Divide take it as 0.
- Nothing resets a variable at the end of a round.
- A map and a mode talk through Global and Object variables. Each file declares what it shares, with the same Initial Value. A
  variable that nothing uses in the map is often there for the mode.

A name can also come over a wire from an Identifier node. It means the same as typing it.

## Custom events

A trigger starts every On Custom Event of the same name and **the same kind**:

| Kind | Reaches | The trigger |
| --- | --- | --- |
| Custom Event | its own brain | waits for the listener |
| Global | every brain | waits for each listener, one after another |
| Global Async | every brain | goes on at once, and each listener runs by itself |

A Global trigger never starts a Global Async event, or the reverse. In one brain, two On Custom Event nodes with the same name
leave only one that runs. A trigger can send one Object, one Number and one Object List.

An event that triggers itself needs a Wait, or it can crash the server.

## Stopwatches

A stopwatch is only a name, shared by every brain. It has no scope and no Declare, and it doesn't exist until a Create
Stopwatch runs.

- Start carries on from where it was. Restart starts from 0. **Reset goes to 0 and stops.**
- On Stopwatch Reaches N Seconds runs each time the stopwatch passes that time.
- Get Stopwatch Elapsed Time gives -1 for one that doesn't exist.

## Object references

An Object Reference points to one object placed in Forge by its EntryId. `65535` is no object. `0` is the first object in the
map, which is often not the one the person meant. Only Dynamic objects can be used by a script.

## Reading order

1. List the events. They're everything the script can react to.
2. Read the Declares, to know what the script remembers and for whom.
3. Follow each event's execution wires in order. At each node, look back along its data inputs.
4. When it reaches a trigger, go on at the events of that name and kind, in any brain.
5. Note every Wait. Others can change variables, die or leave while it waits.
6. Ask what happens at the end of a round, when a player dies, and when one leaves.
