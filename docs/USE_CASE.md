# Use case: Add authentication and backend services to an application

## Purpose

This use case describes how a product team uses SpakCloud to set up authentication for one application, integrate it with a client, and manage related backend features from a single console.

## Actors

- **Primary actor:** application developer or project administrator using the SpakCloud console.
- **Supporting actor:** an end user who signs up for or signs in to the application.
- **External services:** MongoDB, an email provider such as Resend, and any OAuth providers or storage service the project administrator configures.

## Goal

Give an application its own authentication configuration, user store, and API surface, while allowing its maintainers to manage access, observe activity, and add common backend capabilities without building each administrative workflow from scratch.

## Preconditions

1. The SpakCloud backend and console are running.
2. The platform has valid MongoDB configuration for its platform database and project databases.
3. A developer can create or access a platform account.
4. Email and social sign-in credentials are configured if those optional flows are required.

## Main success flow

1. **Create a project.** The developer signs in to the console and creates a project representing one application. The project receives its own project identifier, API key, JWT settings, and database configuration.
2. **Choose data ownership.** The developer selects the managed MongoDB mode or connects an external MongoDB database, then confirms that the connection works.
3. **Set authentication policy.** The developer configures password requirements, token and session lifetimes, email verification, account lockout, and optional IP restrictions. They can also configure project branding and the hosted sign-in page.
4. **Enable sign-in methods.** The developer uses the project's API key to integrate the sign-up, login, password reset, and current-user endpoints. If needed, they enable TOTP two-factor authentication, request magic links, or configure OAuth providers and callback URLs.
5. **Authenticate an end user.** The end user creates an account or signs in through the application's chosen flow. SpakCloud validates the request, applies project policy, records the user and session in the project's data store, and returns the authentication result. Email-dependent steps use the configured email service.
6. **Protect application data.** The developer defines project resources in the console. The platform exposes CRUD routes for those resources and checks the caller's project identity and permissions before handling requests.
7. **Connect events and services.** As the application grows, the developer can configure webhooks, realtime channels, file storage, chat, notifications, or edge functions triggered by HTTP requests, webhooks, scheduled jobs, or authentication events.
8. **Operate the project.** The developer reviews API analytics, audit events, user sessions, suspicious activity, function invocation logs, and realtime usage. They can revoke sessions, manage users and collaborators, or rotate project keys when access needs to change.

## Alternate and exception flows

- **Email is not configured:** sign-in may work, but verification, password-reset, and magic-link messages cannot be delivered until a working email provider is configured.
- **OAuth credentials or callbacks are invalid:** the provider login flow cannot complete; the developer corrects the provider configuration and registered callback URLs.
- **A database connection fails:** project operations that need that database fail until its URI, credentials, network access, or database availability are corrected.
- **A caller lacks access:** API-key, project-access, role, or resource-permission checks reject the request instead of returning protected data.
- **A project reaches a configured limit:** plan enforcement can reject project creation or API operations when the corresponding plan quota is exhausted.
- **A login triggers security controls:** repeated failed attempts may lock an account; administrators can inspect security activity and unlock the user where appropriate.
- **A custom function fails or times out:** the function result is reported as an error or timeout and can be inspected in invocation logs. Function code should be treated as trusted because the current worker-thread runner is not a hardened sandbox.
- **A user chooses a payment plan:** plan display and quota models exist, but checkout is currently mocked and does not complete a real purchase.

## Postconditions

- The application has a project-scoped authentication configuration and API key.
- End-user accounts, sessions, and project data are associated with that project and its selected MongoDB mode.
- The developer can manage users and project services from the console and can observe available analytics and logs.
- Optional email, OAuth, Redis, and S3-compatible features work only when their external configuration is valid.

## Related use cases

- Add a new sign-in provider or update password/session policy.
- Review and revoke a user's sessions after a security event.
- Define a resource and use its generated CRUD API from an application.
- Send application events to configured webhooks or realtime subscribers.
- Create and monitor a trusted edge function for a project workflow.
