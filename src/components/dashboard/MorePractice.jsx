import useUiText from '../../hooks/useUiText.js';

/** The name of the door to /level/<level>: the library of that level, never a second course. */
export default function MorePractice({ level }) {
  const { say } = useUiText();
  const code = level.toUpperCase();
  return <>{say(`More practice for ${code}`, `Mehr üben für ${code}`)}</>;
}
