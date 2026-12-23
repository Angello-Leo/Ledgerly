<script>
  import Icon from './Icon.svelte';
  import SignInForm from './SignInForm.svelte';
  import logo from '../../assets/logo.png';

  const contact = import.meta.env.VITE_CONTACT_EMAIL;
  const mailto = `mailto:${contact}?subject=${encodeURIComponent('Access to your budget planner')}`;
</script>

<main class="gate">
  <div class="card gate-card">
    <img class="brand-logo" src={logo} alt="" />
    <h1>This is a private project</h1>
    <p class="muted">Please contact the owner for more details.</p>
    {#if contact}
      <a class="btn btn-primary gate-wide" href={mailto}><Icon name="mail" size={16} /> Email the owner</a>
      <div class="muted gate-address">{contact}</div>
    {/if}
    <div class="hr"></div>
    <div class="gate-signin">
      <div class="card-title">Already have access? Sign in</div>
      <SignInForm />
    </div>
  </div>
</main>
