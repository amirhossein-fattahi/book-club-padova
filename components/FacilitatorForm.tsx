import RegistrationForm from './RegistrationForm';

export default function FacilitatorForm({ registrationOpen = true }: {
  registrationOpen?: boolean;
}) {
  return <RegistrationForm kind="facilitator" registrationOpen={registrationOpen} />;
}
