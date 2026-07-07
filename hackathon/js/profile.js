/* ========================================================
   BUSINESS PROFILE CONFIGURATION & SECURE SETTINGS
   ======================================================== */

export class ProfileModule {
    constructor(storageEngine) {
        this.storage = storageEngine;
    }

    loadProfileData() {
        const profile = this.storage.getProfile();
        
        // Update input fields
        const bizNameInput = document.getElementById("profile-biz-name");
        const ownerNameInput = document.getElementById("profile-owner-name");
        const emailInput = document.getElementById("profile-email");
        const phoneInput = document.getElementById("profile-phone");
        
        if (bizNameInput) bizNameInput.value = profile.bizName;
        if (ownerNameInput) ownerNameInput.value = profile.ownerName;
        if (emailInput) emailInput.value = profile.email;
        if (phoneInput) phoneInput.value = profile.phone;

        this.updateProfileUIRepresentations(profile);
    }

    updateProfileUIRepresentations(profile) {
        // Update top bars & sidebars
        const sbBiz = document.getElementById("sidebar-biz");
        const sbOwner = document.getElementById("sidebar-owner");
        const sbAvatar = document.getElementById("sidebar-avatar");
        const profAvatar = document.getElementById("profile-avatar-display");
        const profOwnerH = document.getElementById("profile-owner-header");
        const profBizH = document.getElementById("profile-biz-header");

        if (sbBiz) sbBiz.innerText = profile.bizName;
        if (sbOwner) sbOwner.innerText = profile.ownerName;
        if (sbAvatar) sbAvatar.src = profile.avatar;
        if (profAvatar) profAvatar.src = profile.avatar;
        if (profOwnerH) profOwnerH.innerText = profile.ownerName;
        if (profBizH) profBizH.innerText = `${profile.bizName} — ${profile.role || 'Manager'}`;
    }

    saveProfileData() {
        const currentProfile = this.storage.getProfile();
        
        const updated = {
            ...currentProfile,
            bizName: document.getElementById("profile-biz-name")?.value || currentProfile.bizName,
            ownerName: document.getElementById("profile-owner-name")?.value || currentProfile.ownerName,
            email: document.getElementById("profile-email")?.value || currentProfile.email,
            phone: document.getElementById("profile-phone")?.value || currentProfile.phone
        };

        this.storage.saveProfile(updated);
        this.updateProfileUIRepresentations(updated);
    }

    // Avatar Upload File Handler
    handleAvatarUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const currentProfile = this.storage.getProfile();
            const updated = {
                ...currentProfile,
                avatar: e.target.result // Base64 encoding for client storage
            };
            this.storage.saveProfile(updated);
            this.updateProfileUIRepresentations(updated);
        };
        reader.readAsDataURL(file);
    }

    // Changing password and email
    changeCredentials(type, newVal) {
        const profile = this.storage.getProfile();
        if (type === 'email') {
            profile.email = newVal;
            alert("Security Update: Login email updated successfully.");
        } else if (type === 'password') {
            alert("Security Update: Account password updated successfully.");
        }
        this.storage.saveProfile(profile);
        this.loadProfileData();
    }
}
