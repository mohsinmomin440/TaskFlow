export function buildVerificationEmail({ name, verifyUrl }) {
  return {
    subject: 'Verify your TaskFlow email address',
    text: `Hi ${name},\n\nPlease verify your TaskFlow account by opening the link below:\n${verifyUrl}\n\nThis link expires in 24 hours.\n`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; background:#0B0D12; color:#F5F6FA; padding:32px;">
        <div style="max-width:520px; margin:0 auto; background:#171B25; border:1px solid #292F3D; border-radius:12px; padding:28px;">
          <h2 style="margin:0 0 12px; color:#8B7CFF;">Verify your TaskFlow email</h2>
          <p style="color:#9299AA; line-height:1.6;">Hi ${name}, welcome to TaskFlow. Confirm your email address to activate full account recovery and notifications.</p>
          <a href="${verifyUrl}" style="display:inline-block; margin:20px 0; padding:12px 22px; background:#8B7CFF; color:#0B0D12; font-weight:600; text-decoration:none; border-radius:8px;">Verify Email</a>
          <p style="color:#9299AA; font-size:12px;">Or copy this URL: ${verifyUrl}</p>
        </div>
      </div>
    `,
  };
}

export function buildPasswordResetEmail({ name, resetUrl }) {
  return {
    subject: 'Reset your TaskFlow password',
    text: `Hi ${name},\n\nReset your TaskFlow password using the link below (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this message.\n`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; background:#0B0D12; color:#F5F6FA; padding:32px;">
        <div style="max-width:520px; margin:0 auto; background:#171B25; border:1px solid #292F3D; border-radius:12px; padding:28px;">
          <h2 style="margin:0 0 12px; color:#8B7CFF;">Reset your password</h2>
          <p style="color:#9299AA; line-height:1.6;">Hi ${name}, we received a password reset request for your TaskFlow account. This link expires in 1 hour.</p>
          <a href="${resetUrl}" style="display:inline-block; margin:20px 0; padding:12px 22px; background:#5B8CFF; color:#0B0D12; font-weight:600; text-decoration:none; border-radius:8px;">Reset Password</a>
          <p style="color:#9299AA; font-size:12px;">Or copy this URL: ${resetUrl}</p>
        </div>
      </div>
    `,
  };
}

export function buildWorkspaceInviteEmail({ workspaceName, inviterName, role, inviteUrl }) {
  return {
    subject: `You were invited to join ${workspaceName} on TaskFlow`,
    text: `${inviterName} invited you to join workspace "${workspaceName}" as ${role}.\n\nOpen this link to respond:\n${inviteUrl}\n`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; background:#0B0D12; color:#F5F6FA; padding:32px;">
        <div style="max-width:520px; margin:0 auto; background:#171B25; border:1px solid #292F3D; border-radius:12px; padding:28px;">
          <h2 style="margin:0 0 12px; color:#8B7CFF;">Workspace Invitation</h2>
          <p style="color:#9299AA; line-height:1.6;"><strong>${inviterName}</strong> invited you to collaborate in <strong>${workspaceName}</strong> with the <strong>${role}</strong> role.</p>
          <a href="${inviteUrl}" style="display:inline-block; margin:20px 0; padding:12px 22px; background:#8B7CFF; color:#0B0D12; font-weight:600; text-decoration:none; border-radius:8px;">Review Invitation</a>
          <p style="color:#9299AA; font-size:12px;">Or copy this URL: ${inviteUrl}</p>
        </div>
      </div>
    `,
  };
}
