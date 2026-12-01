import React from 'react'

import successCheckSVG from './images/modal/check.svg'
import successCheckInvitationSVG from './images/modal/invitation.svg'
import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'
import Button from 'components/common/button'
import Modal from 'components/common/modal'

const ClaimSuccessModal = ({
  className,
  setClaimModalActive,
  setClaimModalEditActive,
  isDataProviderHasAccounts,
  setModalActive,
  onClose,
  newEmail,
  contactData,
}: any) => (
  <Modal
    aria-label="Claim success modal"
    onClose={() => {
      setClaimModalActive(false)
      setClaimModalEditActive(false)
      setModalActive(false)
    }}
    className={classNames.use(styles.modal, className)}
  >
    <Modal.Title>Create Repository Dashboard Account</Modal.Title>
    {isDataProviderHasAccounts ? (
      <Modal.Content tag="div" className={styles['success-modal-content']}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          className={styles['success-image-check']}
        >
          <image href={successCheckSVG} />
        </svg>
        <p>
          We sent your request to the registered repository manager for
          approval. You will be contacted at{' '}
          <b className={styles['success-modal-email']}> {contactData.email}</b>{' '}
          as soon repository manager approves your request.{' '}
        </p>
      </Modal.Content>
    ) : (
      <Modal.Content tag="div" className={styles['success-modal-content']}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          className={
            newEmail
              ? styles['success-image-invitation']
              : styles['success-image-check']
          }
        >
          <image
            href={newEmail ? successCheckInvitationSVG : successCheckSVG}
          />
        </svg>
        {newEmail ? (
          <p>
            We will now check your eligibility for a Repository Dashboard
            Account and contact you at <b>{newEmail}</b>. It may take a few
            business days.
          </p>
        ) : (
          <p>
            We sent the invitation to join Repository Dashboard to{' '}
            <b>{contactData.email}</b>. Please, check your inbox and follow the
            link to continue.
          </p>
        )}
      </Modal.Content>
    )}
    <Modal.Footer className={styles['footer-close']}>
      <Button onClick={onClose} variant="contained">
        Close
      </Button>
    </Modal.Footer>
  </Modal>
)

export default ClaimSuccessModal
