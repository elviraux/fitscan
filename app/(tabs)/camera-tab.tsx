import { Redirect } from 'expo-router';

// This screen exists only for the tab to exist in the layout.
// The actual log-food screen is presented as a modal from root.
export default function CameraTabRedirect() {
  return <Redirect href="/" />;
}
