(function () {
  'use strict';

  function trim(s) {
    return (s || '').trim();
  }

  function collectPayload(form) {
    const role = form.dataset.roleTitle || 'Open role';
    return {
      role: role,
      name: trim(form.elements.namedItem('applicantName')?.value),
      email: trim(form.elements.namedItem('applicantEmail')?.value),
      portfolio: trim(form.elements.namedItem('applicantPortfolio')?.value),
      salary: trim(form.elements.namedItem('applicantSalary')?.value),
      linkedin: trim(form.elements.namedItem('applicantLinkedin')?.value),
      note: trim(form.elements.namedItem('applicantNote')?.value),
    };
  }

  function validate(payload) {
    if (!payload.name) return 'Please enter your name.';
    if (!payload.email) return 'Please enter your email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return 'Please enter a valid email address.';
    if (!payload.portfolio) return 'Please enter your portfolio URL.';
    if (!payload.salary) return 'Please enter your salary expectations.';
    return '';
  }

  function bodyText(payload) {
    const lines = [
      'Job application — ' + payload.role,
      '',
      'Name: ' + payload.name,
      'Email: ' + payload.email,
      'Portfolio: ' + payload.portfolio,
      'Salary expectations: ' + payload.salary,
    ];
    if (payload.linkedin) lines.push('LinkedIn: ' + payload.linkedin);
    if (payload.note) {
      lines.push('', 'Message:', payload.note);
    }
    lines.push('', '(Please attach your CV/resume when sending this email.)');
    return lines.join('\n');
  }

  function shortMessage(payload) {
    return (
      'Hi Coinroutes — I would like to apply for ' +
      payload.role +
      '.\n\nName: ' +
      payload.name +
      '\nEmail: ' +
      payload.email +
      '\nPortfolio: ' +
      payload.portfolio +
      '\nSalary expectations: ' +
      payload.salary +
      (payload.linkedin ? '\nLinkedIn: ' + payload.linkedin : '') +
      (payload.note ? '\n\n' + payload.note : '')
    );
  }

  var SUCCESS_HIDE_MS = 4500;

  function showFeedback(form, message, kind) {
    var el = form.querySelector('.axiom-job-apply__feedback');
    if (!el) return;
    if (form._axiomApplyFeedbackTimer) {
      clearTimeout(form._axiomApplyFeedbackTimer);
      form._axiomApplyFeedbackTimer = null;
    }
    el.textContent = message;
    el.hidden = !message;
    el.classList.remove('is-error', 'is-success');
    if (kind === 'error') el.classList.add('is-error');
    if (kind === 'success') el.classList.add('is-success');
    if (kind === 'success' && message) {
      form._axiomApplyFeedbackTimer = setTimeout(function () {
        showFeedback(form, '', null);
      }, SUCCESS_HIDE_MS);
    }
  }

  document.querySelectorAll('.axiom-job-apply__form').forEach(function (form) {
    var applyEmail = form.dataset.applyEmail || 'careers@coinroutes.tech';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = collectPayload(form);
      var err = validate(payload);
      if (err) {
        showFeedback(form, err, 'error');
        return;
      }
      showFeedback(
        form,
        'Application prepared successfully. Your email app will open — attach your CV and send to finish.',
        'success'
      );
      var subject = encodeURIComponent('Application: ' + payload.role);
      var body = encodeURIComponent(bodyText(payload));
      window.setTimeout(function () {
        window.location.href = 'mailto:' + applyEmail + '?subject=' + subject + '&body=' + body;
      }, 120);
    });

    form.querySelectorAll('[data-apply-channel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var payload = collectPayload(form);
        var err = validate(payload);
        if (err) {
          showFeedback(form, err, 'error');
          return;
        }
        var text = encodeURIComponent(shortMessage(payload));
        var channel = btn.getAttribute('data-apply-channel');
        var url = form.dataset.telegramUrl;
        var successCopy =
          channel === 'whatsapp'
            ? 'Application sent to WhatsApp. Review the message and tap Send to complete.'
            : 'Application sent to Telegram. Review the message and tap Send to complete.';
        if (channel === 'whatsapp') url = form.dataset.whatsappUrl;
        if (!url) {
          showFeedback(form, 'This channel is not configured yet. Please use email.', 'error');
          return;
        }
        showFeedback(form, successCopy, 'success');
        var sep = url.indexOf('?') >= 0 ? '&' : '?';
        window.setTimeout(function () {
          window.open(url + sep + 'text=' + text, '_blank', 'noopener,noreferrer');
        }, 120);
      });
    });
  });
})();