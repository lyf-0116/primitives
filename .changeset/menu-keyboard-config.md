---
'@radix-ui/react-roving-focus': minor
'@radix-ui/react-menu': minor
'@radix-ui/react-dropdown-menu': minor
---

Added a single `keyboard` configuration to `Menu.Root` (forwarded by `DropdownMenu.Root`) that drives both the roving focus key map and the menu action keys, plus configurable hover timing. Platform key remaps such as `j` for next item and `l` to expand a submenu now work end to end: the RovingFocusGroup key table is configurable via a new `keyMap` prop and orientation filtering resolves bindings by mapped axis intent, while an expand-key hit makes roving focus yield. The hover-open delay (`hoverOpenDelay`, default `100ms`) and pointer grace delay (`pointerGraceDelay`, default `300ms`) come from the same config; leaving a trigger while a hover-open is pending no longer clears the timer outright, it converts the pending open into a revocable state coordinated with the open wait so diagonal moves into a not-yet-mounted submenu still open it. Default arrow, Enter and Space behavior is unchanged.
