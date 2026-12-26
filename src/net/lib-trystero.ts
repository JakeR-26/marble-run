// Re-exports only what is used: importing 'trystero' itself dynamically would defeat tree shaking.
export { getRelaySockets, joinRoom, setRelayConnectivity } from 'trystero';
