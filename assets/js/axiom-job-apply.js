(function () {
  'use strict';

  var MAX_CV_BYTES = 5 * 1024 * 1024;
  var CV_TYPES = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  var SUCCESS_HIDE_MS = 5000;

  function trim(s) {
    return (s || '').trim();
  }

  function collectFields(form) {
    return {
      role: form.dataset.roleTitle || 'Open role',
      name: trim(form.elements.namedItem('applicantName') && form.elements.namedItem('applicantName').value),
      email: trim(form.elements.namedItem('applicantEmail') && form.elements.namedItem('applicantEmail').value),
      portfolio: trim(form.elements.namedItem('applicantPortfolio') && form.elements.namedItem('applicantPortfolio').value),
      salary: trim(form.elements.namedItem('applicantSalary') && form.elements.namedItem('applicantSalary').value),
      linkedin: trim(form.elements.namedItem('applicantLinkedin') && form.elements.namedItem('applicantLinkedin').value),
      note: trim(form.elements.namedItem('applicantNote') && form.elements.namedItem('applicantNote').value),
    };
  }

  function validate(fields, file) {
    if (!fields.name) return 'Please enter your name.';
    if (!fields.email) return 'Please enter your email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return 'Please enter a valid email address.';
    if (!fields.portfolio) return 'Please enter your portfolio URL.';
    if (!fields.salary) return 'Please enter your salary expectations.';
    if (!file) return 'Please attach your CV or resume.';
    if (!cvKind(file)) return 'CV must be a PDF or Word file (.pdf, .doc, .docx).';
    if (file.size > MAX_CV_BYTES) return 'CV must be 5 MB or smaller.';
    return '';
  }

  function cvKind(file) {
    var name = (file.name || '').toLowerCase();
    var ext = name.split('.').pop();
    if (CV_TYPES[ext]) return ext;
    if (file.type === CV_TYPES.pdf) return 'pdf';
    if (file.type === CV_TYPES.doc) return 'doc';
    if (file.type === CV_TYPES.docx) return 'docx';
    return '';
  }

  function readFileBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || '');
        var comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = function () {
        reject(new Error('Could not read the CV file.'));
      };
      reader.readAsDataURL(file);
    });
  }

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

  function setBusy(form, busy) {
    var btn = form.querySelector('.axiom-job-apply__submit');
    if (!btn) return;
    btn.disabled = busy;
    btn.textContent = busy ? 'Sending…' : 'Send application';
  }

  function setFileLabel(input) {
    var row = input.closest('.axiom-job-apply__file-row');
    if (!row) return;
    var label = row.querySelector('.axiom-job-apply__file-name');
    if (!label) return;
    var file = input.files && input.files[0];
    label.textContent = file ? file.name : 'No file chosen';
    label.classList.toggle('is-selected', !!file);
  }

  document.querySelectorAll('.axiom-job-apply__form').forEach(function (form) {
    var fileInput = form.elements.namedItem('applicantCv');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        setFileLabel(fileInput);
      });
    }
    form.addEventListener('reset', function () {
      window.setTimeout(function () {
        if (fileInput) setFileLabel(fileInput);
      }, 0);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var sheetUrl = trim(form.dataset.sheetUrl);
      var fields = collectFields(form);
      var fileInput = form.elements.namedItem('applicantCv');
      var file = fileInput && fileInput.files && fileInput.files[0];
      var err = validate(fields, file);
      if (err) {
        showFeedback(form, err, 'error');
        return;
      }
      if (!sheetUrl) {
        showFeedback(form, 'Applications are not connected to a Google Sheet yet.', 'error');
        return;
      }

      setBusy(form, true);
      showFeedback(form, '', null);

      readFileBase64(file)
        .then(function (cvBase64) {
          var kind = cvKind(file);
          return fetch(sheetUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              role: fields.role,
              name: fields.name,
              email: fields.email,
              portfolio: fields.portfolio,
              salary: fields.salary,
              linkedin: fields.linkedin,
              note: fields.note,
              cvName: file.name,
              cvMime: CV_TYPES[kind] || file.type || 'application/octet-stream',
              cvBase64: cvBase64,
            }),
          });
        })
        .then(function () {
          form.reset();
          showFeedback(form, 'Application sent. We received your details and CV.', 'success');
        })
        .catch(function () {
          showFeedback(form, 'Could not send the application. Please try again.', 'error');
        })
        .finally(function () {
          setBusy(form, false);
        });
    });
  });
})();