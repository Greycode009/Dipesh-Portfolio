/** A field people never see. Bots fill it in, and the API drops the message. */
export default function BotTrap() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-label="Leave this empty" />
    </div>
  );
}
