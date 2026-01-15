export function html({ url, host, email }: { url: string; host?: string; email: string }) {
  const escapedEmail = `${email.replace(/\./g, "&#8203;.")}`
  const escapedHost = "Lunox Forms"

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <title>Sign in to Lunox Forms</title>
  <style>
    @font-face {
      font-family: 'Stop Motion';
      src: url('${process.env.NEXT_PUBLIC_APP_URL}/fonts/Stopmotion.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
    
    @media only screen and (max-width: 620px) {
      table.body h1 {
        font-size: 28px !important;
        margin-bottom: 10px !important;
      }
      
      table.body p,
      table.body ul,
      table.body ol,
      table.body td,
      table.body span,
      table.body a {
        font-size: 16px !important;
      }
      
      table.body .wrapper,
      table.body .article {
        padding: 10px !important;
      }
      
      table.body .content {
        padding: 0 !important;
      }
      
      table.body .container {
        padding: 0 !important;
        width: 100% !important;
      }
      
      table.body .main {
        border-left-width: 0 !important;
        border-radius: 0 !important;
        border-right-width: 0 !important;
      }
      
      table.body .btn table {
        width: 100% !important;
      }
      
      table.body .btn a {
        width: 100% !important;
      }
      
      table.body .img-responsive {
        height: auto !important;
        max-width: 100% !important;
        width: auto !important;
      }
    }
    
    @media all {
      .ExternalClass {
        width: 100%;
      }
      
      .ExternalClass,
      .ExternalClass p,
      .ExternalClass span,
      .ExternalClass font,
      .ExternalClass td,
      .ExternalClass div {
        line-height: 100%;
      }
      
      .apple-link a {
        color: inherit !important;
        font-family: inherit !important;
        font-size: inherit !important;
        font-weight: inherit !important;
        line-height: inherit !important;
        text-decoration: none !important;
      }
      
      #MessageViewBody a {
        color: inherit;
        text-decoration: none;
        font-size: inherit;
        font-family: inherit;
        font-weight: inherit;
        line-height: inherit;
      }
      
      .btn-primary table td:hover {
        background-color: #8bba44 !important;
      }
      
      .btn-primary a:hover {
        background-color: #8bba44 !important;
        border-color: #8bba44 !important;
      }
    }
  </style>
</head>
<body style="background-color: #f6f6f6; font-family: Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased; font-size: 16px; line-height: 1.4; margin: 0; padding: 0; -ms-text-size-adjust: 100%; -webkit-text-size-adjust: 100%;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" class="body" style="border-collapse: separate; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #f6f6f6; width: 100%;" width="100%" bgcolor="#f6f6f6">
    <tr>
      <td style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top;" valign="top">&nbsp;</td>
      <td class="container" style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top; display: block; max-width: 580px; padding: 10px; width: 580px; margin: 0 auto;" width="580" valign="top">
        <div class="content" style="box-sizing: border-box; display: block; margin: 0 auto; max-width: 580px; padding: 10px;">

          <!-- START CENTERED WHITE CONTAINER -->
          <table role="presentation" class="main" style="border-collapse: separate; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background: #ffffff; border-radius: 8px; width: 100%;" width="100%">

            <!-- START MAIN CONTENT AREA -->
            <tr>
              <td class="wrapper" style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top; box-sizing: border-box; padding: 20px;" valign="top">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; mso-table-lspace: 0pt; mso-table-rspace: 0pt; width: 100%;" width="100%">
                  <tr>
                    <td style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top;" valign="top">
                      <div style="text-align: center; margin-bottom: 24px;">
                        <img src="${process.env.NEXT_PUBLIC_APP_URL}/assets/wide-logo-light.png" alt="Lunox Forms Logo" style="max-width: 200px; height: auto;">
                      </div>
                      <p style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; font-weight: normal; margin: 0; margin-bottom: 16px;">Hello,</p>
                      <p style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; font-weight: normal; margin: 0; margin-bottom: 16px;">We received a sign-in request for your account: <strong>${escapedEmail}</strong></p>
                      <p style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; font-weight: normal; margin: 0; margin-bottom: 24px;">Click the button below to sign in to ${escapedHost}. If you didn't request this, you can safely ignore this email.</p>
                      <table role="presentation" border="0" cellpadding="0" cellspacing="0" class="btn btn-primary" style="border-collapse: separate; mso-table-lspace: 0pt; mso-table-rspace: 0pt; box-sizing: border-box; width: 100%;" width="100%">
                        <tbody>
                          <tr>
                            <td align="center" style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top; padding-bottom: 16px;" valign="top">
                              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; mso-table-lspace: 0pt; mso-table-rspace: 0pt; width: auto;">
                                <tbody>
                                  <tr>
                                    <td style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top; border-radius: 5px; text-align: center; background-color: #8bba44;" valign="top" align="center" bgcolor="#8bba44">
                                      <a href="${url}" target="_blank" style="border: solid 1px #8bba44; border-radius: 5px; box-sizing: border-box; cursor: pointer; display: inline-block; font-size: 16px; font-weight: bold; margin: 0; padding: 12px 24px; text-decoration: none; text-transform: capitalize; background-color: #8bba44; border-color: #8bba44; color: #ffffff;">Sign In</a>
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <p style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; font-weight: normal; margin: 0; margin-bottom: 16px; color: #666666;">If the button doesn't work, copy and paste this link into your browser:</p>
                      <p style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; font-weight: normal; margin: 0; margin-bottom: 24px; color: #666666; word-break: break-all;"><a href="${url}" style="color: #8bba44; text-decoration: underline;">${url}</a></p>
                      <p style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; font-weight: normal; margin: 0; margin-bottom: 8px; color: #666666;">This link will expire in 24 hours.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- END MAIN CONTENT AREA -->
          </table>
          <!-- END CENTERED WHITE CONTAINER -->

          <!-- START FOOTER -->
          <div class="footer" style="clear: both; margin-top: 10px; text-align: center; width: 100%;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; mso-table-lspace: 0pt; mso-table-rspace: 0pt; width: 100%;" width="100%">
              <tr>
                <td class="content-block" style="font-family: Arial, Helvetica, sans-serif; vertical-align: top; padding-bottom: 10px; padding-top: 10px; color: #999999; font-size: 12px; text-align: center;" valign="top" align="center">
                  <span class="apple-link" style="color: #999999; font-size: 12px; text-align: center;">Lunox Forms - Create beautiful forms with ease</span>
                  <br>
                  <span style="color: #999999; font-size: 12px; text-align: center;">© ${new Date().getFullYear()} Lunox Forms. All rights reserved.</span>
                </td>
              </tr>
            </table>
          </div>
          <!-- END FOOTER -->

        </div>
      </td>
      <td style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; vertical-align: top;" valign="top">&nbsp;</td>
    </tr>
  </table>
</body>
</html>`
}

export function text({ url, host, email }: { url: string; host?: string; email: string }) {
  const escapedHost = "Lunox Forms"

  return `
Sign in to ${escapedHost}

Hello,

We received a sign-in request for your account: ${email}

Click the link below to sign in to ${escapedHost}:
${url}

This link will expire in 24 hours.

If you didn't request this, you can safely ignore this email.

© ${new Date().getFullYear()} Lunox Forms. All rights reserved.
`
}
