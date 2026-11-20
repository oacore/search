/* eslint-disable prefer-const */
import React, { useState } from 'react'

import ClaimModal from './claim-modal'
import ClaimModalEdit from './claim-modal-edit'
import styles from './styles.module.css'
import ClaimSuccessModal from './claim-success-modal'
import fetchClaim from '../../../api/claim'
import fetchDataProviderAccounts from '../../../api/data-provider-accounts'

import Card from 'components/common/card'
import * as classNames from 'components/common/class-names/namespace'
import Button from 'components/common/button'

export async function getClaim({ params: claimParams }: any) {
  const data: any = {}
  let {
    id,
    setIsClaimSuccessModalActive,
    newEmail,
    setNewEmail,
    isDataProviderHasAccounts,
    name,
    email,
    rationale,
    nameFirst,
    emailFirst,
    modalEdit,
  } = claimParams

  try {
    // React 18 renders ClaimCard once for a set to the value it already
    // holds before it bails out, and ClaimCard asks for /account in its
    // render (Q-027): the same e-mail is not set again
    if (modalEdit) {
      if (email !== newEmail) setNewEmail(email)
    } else {
      email = emailFirst
      name = nameFirst
      setNewEmail('')
    }

    const dataProvider = await fetchClaim({
      id,
      name,
      email,
      rationale,
      isDataProviderHasAccounts,
    })
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(dataProvider)) // Debug
    setIsClaimSuccessModalActive(true)
  } catch (errorWithDataProvider: any) {
    return {
      props: {
        error: errorWithDataProvider,
      },
      notFound: true,
    }
  }

  data.is_claim = {
    [id]: true,
  }

  return {
    props: { data },
  }
}

export async function getDataProviderAccounts({ params }: any) {
  const data: any = {}
  let { id, setIsDataProviderHasAccounts } = params
  try {
    const dataProviderAccounts = await fetchDataProviderAccounts({ id })

    if (dataProviderAccounts.length > 0) setIsDataProviderHasAccounts(true)
    data.accounts = {
      [id]: dataProviderAccounts,
    }
  } catch (errorWithDataProvider: any) {
    return {
      props: {
        error: errorWithDataProvider,
      },
      notFound: true,
    }
  }

  return {
    props: { data },
  }
}

const ClaimCard = ({
  nameDataProvider,
  dataProviderType,
  id,
  className,
  contactData,
  isDataProviderHasAccounts,
  setIsDataProviderHasAccounts,
}: any) => {
  const [isClaimModalActive, setIsClaimModalActive] = useState(false)
  const [isClaimModalEditActive, setIsClaimModalEditActive] = useState(false)
  const [isSignInModalActive, setIsSignInModalActive] = useState(false)
  const [isClaimSuccessModalActive, setIsClaimSuccessModalActive] =
    useState(false)
  const [newEmail, setNewEmail] = useState(false)

  getDataProviderAccounts({
    params: { id, setIsDataProviderHasAccounts },
  })

  return (
    <Card className={classNames.use(styles['claim-card'], className)}>
      <div className={classNames.use(styles['card-title'])}>
        Access Repository Dashboard
      </div>
      <div>
        {isDataProviderHasAccounts || dataProviderType === 'starting' ? (
          <>
            Do you manage {nameDataProvider}? Access insider analytics, issue
            reports and manage access to outputs from your repository in the{' '}
            <a
              href="https://core.ac.uk/services/repository-dashboard"
              target="_blank"
              rel="noreferrer"
              className={styles['link-underline']}
            >
              CORE Repository Dashboard!
            </a>
            <span aria-hidden="true" role="img">
              👇
            </span>
          </>
        ) : (
          <>
            Do you manage Open Research Online? Become a{' '}
            <a
              href="https://core.ac.uk/membership"
              target="_blank"
              rel="noreferrer"
            >
              CORE Member
            </a>{' '}
            to access insider analytics, issue reports and manage access to
            outputs from your repository in the{' '}
            <a
              href="https://core.ac.uk/services/repository-dashboard"
              target="_blank"
              rel="noreferrer"
            >
              CORE Repository Dashboard!
            </a>{' '}
            👇
          </>
        )}
      </div>
      <div className={styles['claim-card-actions']}>
        {isDataProviderHasAccounts || dataProviderType === 'starting' ? (
          <>
            <Button
              variant="contained"
              className={styles['claim-card-action']}
              onClick={() => {
                window.open('https://dashboard.core.ac.uk/', '_blank')
              }}
            >
              SIGN IN
            </Button>
            <Button
              className={styles['claim-card-action']}
              onClick={() => setIsClaimModalEditActive(true)}
            >
              Create account
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="contained"
              className={styles['claim-card-action']}
              onClick={() => {
                window.open('https://core.ac.uk/membership', '_blank')
              }}
            >
              Become a member
            </Button>
          </>
        )}

        {isClaimModalActive && (
          <ClaimModal
            contactData={contactData}
            setModalActive={setIsClaimModalActive}
            setModalEditActive={setIsClaimModalEditActive}
            onContinueClick={(options: any) =>
              getClaim({
                params: {
                  id,
                  setIsClaimSuccessModalActive,
                  setNewEmail,
                  isDataProviderHasAccounts,
                  ...options,
                },
              })
            }
            className={
              (isSignInModalActive || isClaimSuccessModalActive) && styles.hide
            }
          />
        )}

        {isClaimModalEditActive && (
          <ClaimModalEdit
            contactData={contactData}
            setModalActive={setIsClaimModalActive}
            setModalEditActive={setIsClaimModalEditActive}
            isDataProviderHasAccounts={isDataProviderHasAccounts}
            onContinueClick={(options: any) =>
              getClaim({
                params: {
                  id,
                  setIsClaimSuccessModalActive,
                  newEmail,
                  setNewEmail,
                  isDataProviderHasAccounts,
                  ...options,
                },
              })
            }
            className={
              (isSignInModalActive || isClaimSuccessModalActive) && styles.hide
            }
          />
        )}
        {isClaimSuccessModalActive && (
          <ClaimSuccessModal
            isModalActive={isClaimSuccessModalActive}
            setClaimModalActive={setIsClaimModalActive}
            setClaimModalEditActive={setIsClaimModalEditActive}
            setSignInModalActive={setIsSignInModalActive}
            setModalActive={setIsClaimSuccessModalActive}
            isDataProviderHasAccounts={isDataProviderHasAccounts}
            onClose={() => {
              if (isClaimModalActive) setIsClaimModalActive(false)
              if (isClaimModalEditActive) setIsClaimModalEditActive(false)
              if (isSignInModalActive) setIsSignInModalActive(false)
              if (isClaimSuccessModalActive) setIsClaimSuccessModalActive(false)
            }}
            newEmail={newEmail}
            contactData={contactData}
          />
        )}
      </div>
    </Card>
  )
}

export default ClaimCard
