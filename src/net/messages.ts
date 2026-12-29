/** Every sentence a player can be shown by the transport. */
export const MSG = {
  full: 'This room is full.',
  noRoom: 'No room with that code.',
  badCode: 'Room codes are 5 letters and numbers. Check it and try again.',
  blocked: 'Found the room, but your network is blocking the connection. Try another network, or turn off your VPN.',
  unreachable: "Can't reach the matchmaking service. Check your internet connection and try again.",
  noWebRtc: "This browser can't connect to other players. Try an up-to-date Chrome, Edge, Firefox or Safari.",
  hostLeft: 'The host closed the room.',
  hostAway: 'The host did not come back, so the room is closed.',
  lost: 'Lost the connection to the host.',
  kicked: 'The host removed you from the room.',
  version: 'You and the host have different versions of the game. Refresh the page and try again.',
} as const;
