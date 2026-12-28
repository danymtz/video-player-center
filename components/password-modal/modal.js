const Modal = {
  render() {
    return `
      <div class="modal" id="modal">
        <div class="modal-box">
          <h2>Ingresa PIN</h2>
          <input type="password" maxlength="4" class="pin-input" id="pinInput" />
          <div class="error" id="error">PIN incorrecto</div>
        </div>
      </div>
    `;
  },

  init(onSuccess) {
    const modal = document.getElementById("modal");
    const pinInput = document.getElementById("pinInput");
    const error = document.getElementById("error");

    let selectedUser = null;

    function open(user) {
      selectedUser = user;
      modal.classList.add("active");
      pinInput.value = "";
      error.style.display = "none";
      setTimeout(() => pinInput.focus(), 100);
    }

    pinInput.addEventListener("keyup", () => {
      if (pinInput.value.length === 4) {
        if (pinInput.value === selectedUser.pin) {
          modal.classList.remove("active");
          onSuccess(selectedUser);
        } else {
          error.style.display = "block";
          pinInput.value = "";
        }
      }
    });

    return { open };
  }
};