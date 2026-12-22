import logo from '../assets/logo.webp?no-inline';

/* The Guest-ly wordmark with its trademark sign, for night backgrounds. An
   image, so the page needs no font for it. */
export function Logo() {
  return <img src={logo} width="124" height="27" alt="Guest-ly" />;
}
