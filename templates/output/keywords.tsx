import React from 'react'

import styles from './styles.module.css'

import Icon from 'components/common/icon'

const Keywords = ({ tags = [], tag: Tag = 'div', ...htmlProps }: any) => (
  <Tag {...htmlProps}>
    {tags && tags.length > 0 && (
      <Icon src="#tag" alt="" className={styles['keywords-icon']} />
    )}
    <ul className={styles['keywords-list']}>
      {tags.map((k: any) => (
        <li key={k}>
          <a
            href={`//core.ac.uk/search?q=${k}`}
            target="_blank"
            rel="noreferrer"
          >
            {k}
          </a>
        </li>
      ))}
    </ul>
  </Tag>
)

export default Keywords
