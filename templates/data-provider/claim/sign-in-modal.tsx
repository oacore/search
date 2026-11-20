// Deprecated
// Use dashboard.core.ac.uk
import React from 'react'

import useInput from '../hooks/use-input'
import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'
import TextField from 'components/common/form/text-field'
import Button from 'components/common/button'
import Modal from 'components/common/modal'

const SignInModal = ({ className, setModalActive, onSignInClick }: any) => {
  const {
    value: userEmail,
    element: elemUserEmail,
    bind: bindUserEmail,
    focus: focusUserEmail,
  } = useInput('', 'elemUserEmail')
  const {
    value: password,
    element: elemPassword,
    bind: bindPassword,
    focus: focusPassword,
  } = useInput('', 'elemPassword')

  const handleSubmit = (evt?: any) => {
    evt.preventDefault()

    if (userEmail && password) onSignInClick({ userEmail, password })
    else {
      focusUserEmail()
      focusPassword()
    }
  }

  return (
    <Modal
      aria-labelledby="login-to-dashboard-modal"
      onClose={() => setModalActive(false)}
      className={classNames.use(styles['modal-sign-in'], className)}
    >
      <Modal.Title id="login-to-dashboard-modal">Sign in</Modal.Title>
      <Modal.Content tag="div">
        <p />
        Sign in Repository Dashboard to see all analytical information and much
        more. <p />
        <TextField
          id={elemUserEmail}
          type="email"
          name={elemUserEmail}
          label="Email"
          {...bindUserEmail}
          required
          placeholder="Enter the email."
          helper={
            <>
              <br />
            </>
          }
        />
        <TextField
          id={elemPassword}
          type="password"
          name={elemPassword}
          label="Password"
          {...bindPassword}
          required
          placeholder="Enter the password."
          helper={
            <>
              <br />
            </>
          }
        />
      </Modal.Content>
      <Modal.Footer className={styles.footer}>
        <Button onClick={handleSubmit} variant="contained">
          Sign in
        </Button>
        <a href="https://dashboard.core.ac.uk/reset">Forgotten password?</a>
      </Modal.Footer>
    </Modal>
  )
}

export default SignInModal
