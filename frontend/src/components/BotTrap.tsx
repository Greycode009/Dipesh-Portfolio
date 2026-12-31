/**
 * A box people never see. Bots tick it, and the API drops the message.
 * It is a checkbox because autofill can fill a hidden text field, which threw
 * away messages from real people.
 */
export default function BotTrap() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <input name="fax_only" type="checkbox" value="yes" tabIndex={-1} autoComplete="off" aria-label="Leave this empty" />
    </div>
  );
}
