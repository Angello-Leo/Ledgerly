<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Icon from './Icon.svelte';
  import SignInForm from './SignInForm.svelte';
  import Footer from './Footer.svelte';
  import logo from '../../assets/logo.png';

  const contact = import.meta.env.VITE_CONTACT_EMAIL;
  // Opens a ready-made draft in Gmail's website instead of the computer's mail app.
  const gmail =
    'https://mail.google.com/mail/?view=cm&fs=1' +
    `&to=${encodeURIComponent(contact)}` +
    `&su=${encodeURIComponent('Access to your budget planner')}` +
    `&body=${encodeURIComponent('Hi,\n\nCould you please give me access to your budget planner?\n\nThank you!')}`;
</script>

<main class="gate">
  <div class="card gate-card">
    <img class="brand-logo" src={logo} alt="" />
    <h1>This is a private project</h1>
    <p class="muted">Please contact the owner for more details.</p>
    {#if contact}
      <a class="btn btn-primary gate-wide" href={gmail} target="_blank" rel="noopener noreferrer"><Icon name="mail" size={16} /> Email the owner</a>
      <div class="muted gate-address">{contact}</div>
    {/if}
    <div class="hr"></div>
    <div class="gate-signin">
      <div class="card-title">Already have access? Sign in</div>
      <SignInForm />
    </div>
  </div>
  <Footer />
</main>
