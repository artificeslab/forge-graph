# Symptoms and causes

Find the symptom, then check in the graph that the cause is really there.

## Nothing happens

| Symptom | Cause | Fix |
| --- | --- | --- |
| The whole brain does nothing | It didn't build: a needed input is empty, or an action has no event | Fix every error in it |
| It works in a match, not when testing in Forge | Scripts don't run in Spartan Test | Test in Spartan Play |
| A custom event never runs | The trigger and the event differ in name or kind, or a local one is in another brain | Make both the same kind. Use Global across brains |
| Only one of two listeners runs | A brain keeps one local listener for each name | Use one event and connect everything to it |
| On Custom Input Tap or Hold, On Menu Item Selected, or On Player Started or Stopped Sprinting works in only one brain | The game keeps the first one that loads | Use the event once, and pass it on with a Global Async custom event |
| An area monitor or wave event never fires | Its monitor or manager is read once, as the script loads | Wire a fixed one, not a variable |
| Object events don't fire for clones | A clone isn't the placed object | Handle the clone where you make it |
| Increment or Toggle does nothing | The variable has no Initial Value | Give it 0 or false |
| A nav marker never shows | A new marker is off | Set Nav Marker Enabled |

## It stops part-way

When a node fails, the rest of that string doesn't run. In a For Each, the rest of the loop doesn't either.

- **Apply Player Trait Set Until Death on a dead player**, or a trait node with Apply Immediately off. Check Get Is Dead first.
- **Math on a variable nobody set**: Add, Subtract, Round To Whole Number, Absolute Value, Square Root. Give it an Initial Value.
- **A local trigger with no listener in its brain.**
- **An AI node with an empty Unit**, such as braindead, magic sight or perception.
- **A Global event where an earlier listener failed.** The later listeners and the trigger stop too. Global Async keeps them apart.

## It goes wrong after round 1

- **Nav markers are gone.** Every round end turns them off. Turn them on again at On Round Start.
- **Menus are gone.** Show Menu To Player again in the new round.
- **Values are left from the last round.** Set variables back at On Round Start. Traits, stopwatches and AI carry on too.
- **A zone or deliverable event runs twice.** It can hook onto the same object again each round. Count it once a round with a
  variable.

## A value is wrong

| Symptom | Cause |
| --- | --- |
| Everyone starts with the first player's value | An Object variable with no Initial Value |
| Two uses of a random value differ | Each wire makes a new one. Store it first |
| Equal never matches a sum | Numbers with fractions drift. Compare with a small margin |
| Random gives fractions | One of its limits isn't a whole number |
| Dividing by zero gives 0 | The game does this on purpose |
| On AI Unit Killed's position is close to the middle of the map | It's 10 times too small. Scale it by 10 |
| A raycast's Hit Normal is too long | It's 10 long, not 1. Normalize it |
| A count of all AI units is too high | It counts AI that hasn't spawned in yet |

## The wrong thing happens to objects

- **Spawn Mode Object copies act as one object.** Read them with Get Object Variable Without Refresh.
- **A clone lost its labels and settings.** Clone Object copies only the type. Spawn Mode Object keeps the settings.
- **An Object Reference moves or deletes the wrong thing.** Look at its EntryId: `0` is the first object in the map.
- **Moving two objects goes one after the other.** A move holds its string until it ends. Start each from its own Global Async event.

## It's slow, or the server crashes

- A custom event that triggers itself with no Wait.
- Work every tick that an event could start.
- Heavy math inside a loop inside Every N Seconds.
